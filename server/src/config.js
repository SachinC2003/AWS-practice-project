import "dotenv/config";
import { readFileSync } from "node:fs";

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function positiveInteger(name, fallback) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return value;
}

const databaseSsl = process.env.DB_SSL === "true";
let databaseCa;

if (databaseSsl) {
  databaseCa = readFileSync(required("DB_SSL_CA_FILE"), "utf8");
}

const jwtSecret = required("JWT_SECRET");
if (Buffer.byteLength(jwtSecret) < 32 || jwtSecret === "replace-me") {
  throw new Error("JWT_SECRET must contain at least 32 bytes.");
}

const s3Bucket = required("S3_BUCKET_NAME");
if (s3Bucket.startsWith("replace-")) {
  throw new Error("Set S3_BUCKET_NAME to the private profile image bucket.");
}

export const config = {
  host: process.env.HOST || "0.0.0.0",
  port: positiveInteger("PORT", 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1h",
  database: {
    host: required("DB_HOST"),
    port: positiveInteger("DB_PORT", 5432),
    database: required("DB_NAME"),
    user: required("DB_USER"),
    password: required("DB_PASSWORD"),
    max: positiveInteger("DB_POOL_MAX", 5),
    ssl: databaseSsl ? { ca: databaseCa, rejectUnauthorized: true } : false,
  },
  s3: {
    region: required("AWS_REGION"),
    bucket: s3Bucket,
    profileUrlExpiresSeconds: positiveInteger(
      "PROFILE_URL_EXPIRES_SECONDS",
      3600,
    ),
  },
};
