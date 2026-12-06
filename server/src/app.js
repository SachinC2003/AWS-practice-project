import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { fileTypeFromBuffer } from "file-type";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import multer from "multer";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "./config.js";
import { pool } from "./db.js";

const app = express();
const s3 = new S3Client({ region: config.s3.region });
const allowedImageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function signToken(userId) {
  return jwt.sign({ sub: userId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
    issuer: "orbit-api",
    audience: "orbit-client",
  });
}

async function profileImageUrl(key) {
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: config.s3.bucket, Key: key }),
    { expiresIn: config.s3.profileUrlExpiresSeconds },
  );
}

async function userResponse(user) {
  return {
    id: user.id,
    username: user.username,
    profileImageUrl: await profileImageUrl(user.profile_image_key),
  };
}

function validateCredentials(username, password) {
  if (
    typeof username !== "string" ||
    !/^[A-Za-z0-9._-]{3,32}$/.test(username)
  ) {
    throw new HttpError(
      400,
      "Username must be 3–32 characters and use only letters, numbers, dots, underscores or hyphens.",
    );
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new HttpError(
      400,
      "Password must be at least 8 characters and no more than 72 bytes.",
    );
  }
}

async function validateImage(file) {
  if (!file) {
    throw new HttpError(400, "A profile picture is required.");
  }

  const detectedType = await fileTypeFromBuffer(file.buffer);
  const extension = detectedType && allowedImageTypes.get(detectedType.mime);
  if (!extension) {
    throw new HttpError(400, "Upload a valid JPEG, PNG, WebP or GIF image.");
  }

  return { extension, mimeType: detectedType.mime };
}

function authenticate(req, res, next) {
  const authorization = req.get("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    return next(new HttpError(401, "Authentication is required."));
  }

  try {
    const claims = jwt.verify(token, config.jwtSecret, {
      issuer: "orbit-api",
      audience: "orbit-client",
    });
    req.userId = claims.sub;
    return next();
  } catch {
    return next(
      new HttpError(401, "Your session is invalid or has expired. Please sign in again."),
    );
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
        file.mimetype,
      )
    ) {
      callback(new HttpError(400, "Upload a JPEG, PNG, WebP or GIF image."));
      return;
    }
    callback(null, true);
  },
});

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Please try again later." },
});

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigin,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json({ limit: "16kb" }));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.post(
  "/api/auth/register",
  authRateLimit,
  upload.single("profilePicture"),
  asyncHandler(async (req, res) => {
    const username =
      typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = req.body?.password;
    validateCredentials(username, password);
    const { extension, mimeType } = await validateImage(req.file);
    const passwordHash = await bcrypt.hash(password, 12);
    const imageKey = `profile-images/${randomUUID()}.${extension}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: config.s3.bucket,
        Key: imageKey,
        Body: req.file.buffer,
        ContentType: mimeType,
        ServerSideEncryption: "AES256",
      }),
    );

    let result;
    try {
      result = await pool.query(
        `INSERT INTO users (id, username, password_hash, profile_image_key)
         VALUES ($1, $2, $3, $4)
         RETURNING id, username, profile_image_key`,
        [randomUUID(), username, passwordHash, imageKey],
      );
    } catch (error) {
      try {
        await s3.send(
          new DeleteObjectCommand({
            Bucket: config.s3.bucket,
            Key: imageKey,
          }),
        );
      } catch (cleanupError) {
        console.error(
          "Could not remove an unused profile image from S3:",
          cleanupError,
        );
      }
      throw error;
    }

    const user = await userResponse(result.rows[0]);
    res.status(201).json({ token: signToken(user.id), user });
  }),
);

app.post(
  "/api/auth/login",
  authRateLimit,
  asyncHandler(async (req, res) => {
    const username =
      typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = req.body?.password;

    if (
      !username ||
      typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new HttpError(400, "Enter your username and password.");
    }

    const result = await pool.query(
      `SELECT id, username, password_hash, profile_image_key
       FROM users WHERE LOWER(username) = LOWER($1)`,
      [username],
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      throw new HttpError(401, "Username or password is incorrect.");
    }

    res.json({ token: signToken(user.id), user: await userResponse(user) });
  }),
);

app.get(
  "/api/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const result = await pool.query(
      "SELECT id, username, profile_image_key FROM users WHERE id = $1",
      [req.userId],
    );
    if (!result.rows[0]) {
      throw new HttpError(404, "Account not found.");
    }

    res.json({ user: await userResponse(result.rows[0]) });
  }),
);

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    res.status(status).json({
      error:
        status === 413
          ? "Profile pictures must be 5 MB or smaller."
          : "The uploaded profile picture could not be processed.",
    });
    return;
  }

  if (error.code === "23505") {
    res.status(409).json({ error: "That username is already registered." });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }

  console.error("API request failed:", error);
  res.status(500).json({ error: "The server could not complete your request." });
});

export default app;
