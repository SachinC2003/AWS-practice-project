<<<<<<< HEAD
# AWS Practice Project

This repository contains a React client and a Node.js/Express API for creating
an account, signing in, and showing a profile dashboard.

## Application architecture

- The React/Vite build is served by Nginx on the public-subnet frontend EC2.
- Nginx proxies `/api` to an **internal Application Load Balancer**.
- The internal ALB distributes requests to the two Node.js EC2 instances in the
  private application subnets. Each instance listens on port `4000`; the ALB
  health check uses `/health`.
- Both API instances use the same RDS PostgreSQL database and private S3 bucket.
- Profile images are private S3 objects. The API returns short-lived presigned
  image URLs; passwords are bcrypt-hashed and never returned.

Use two application subnets in separate Availability Zones for the internal
ALB, and two separate database subnets for the RDS DB subnet group. RDS should
not be installed on an EC2 instance.

## API

- `POST /api/auth/register` - multipart form fields `username`, `password`,
  `profilePicture`; creates an account and returns a JWT and safe profile.
- `POST /api/auth/login` — JSON `{ "username": "...", "password": "..." }`.
- `GET /api/me` — requires `Authorization: Bearer <token>`.
- `GET /health` — ALB target health check.

Usernames are case-insensitive, 3-32 characters, and unique. Passwords must be
at least 8 characters. Profile images must be JPEG, PNG, WebP, or GIF and no
larger than 5 MB.

## Environment and credentials

Copy the templates and fill in environment-specific values:

```powershell
Copy-Item client\.env.example client\.env
Copy-Item server\.env.example server\.env
```

`client/.env` uses `VITE_API_BASE_URL=/api`; keep this value when Nginx proxies
the API on the same origin. Vite proxies `/api` to `localhost:4000` for local
development.

Set these server values:

- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`: the RDS endpoint
  (hostname only), port, database, and a dedicated least-privilege app account.
- `DB_SSL=true` and `DB_SSL_CA_FILE`: enable certificate-validated TLS for RDS;
  point this at the AWS RDS CA bundle on the EC2 instance. Leave SSL off only
  for local PostgreSQL.
- `JWT_SECRET`: generate a unique random value of at least 32 bytes for each
  environment. For example:
  `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`
- `AWS_REGION` and `S3_BUCKET_NAME`: the bucket's region and private bucket name.
- `CORS_ORIGIN`: the exact frontend origin if the browser calls the API
  cross-origin. With the included same-origin Nginx proxy, it is not used by
  normal browser requests.
- `DB_POOL_MAX`: maximum DB connections per API instance. The default of 5
  means up to 10 pooled connections across two instances.

Do not commit `.env` files or put AWS access keys in them. Attach an EC2 instance
profile/IAM role to **both backend EC2 instances**, with the restricted policy
in `server/policies/profile-image-s3-policy.json` after replacing the bucket
name. The AWS SDK uses that role automatically. For local development, use a
named AWS CLI profile instead of putting access keys in `.env`; set
`AWS_PROFILE` in `server/.env` to that profile name.

The S3 bucket should have Block Public Access enabled. The API writes images
with server-side encryption and grants browser access only through expiring
presigned URLs.

## Local development

1. Create a local PostgreSQL database and update `server/.env`.
2. Configure AWS credentials locally with an AWS CLI profile and update the
   region and bucket name in `server/.env`.
3. Initialize the schema and start the API:

   ```powershell
   Set-Location server
   npm install
   npm run db:init
   npm run dev
   ```

4. In a second terminal, start the React client:

   ```powershell
   Set-Location client
   npm install
   npm run dev
   ```

Open the Vite URL shown in the terminal (usually `http://localhost:5173`).
Creating an account stores its image in S3 and then opens the dashboard. Use
the sign-in link on the page to log in again.

## AWS deployment notes

1. Put the frontend EC2 in the public subnet. Serve the contents of
   `client/dist` using Nginx and adapt `client/nginx.conf.example`; replace
   `INTERNAL_BACKEND_ALB_DNS` with the internal ALB DNS name.
2. Place the internal ALB across the two private application subnets. Its
   listener forwards to a target group on port `4000`; use `/health` as the
   health-check path.
3. Place one API EC2 in each private application subnet. Install Node.js 22+,
   deploy `server`, populate its environment from protected configuration, run
   `npm ci` and `npm start`, and ensure the process restarts on instance reboot.
   Run `npm run db:init` once against RDS before serving traffic.
4. Use security-group references: internet to frontend on HTTP/HTTPS; frontend
   EC2 to the internal ALB listener; ALB security group to API EC2 port `4000`;
   API EC2 security group to RDS port `5432`. Do not expose the API instances or
   RDS publicly. Restrict SSH to a trusted IP or use Systems Manager.
5. Add an S3 Gateway VPC endpoint for private API instances where possible, and
   enable RDS backups and Multi-AZ for a resilient deployment.

For production, keep database passwords and JWT secrets in AWS Secrets Manager
or Systems Manager Parameter Store and inject them at runtime; do not bake them
into the application bundle or AMI.
=======
# AWS-practice-project
Practicing the aws services with simple full stack project 
>>>>>>> e9ad769649e6d0ed155e7e65191371bc3c665804
