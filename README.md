# Orbit AWS Practice Project

Orbit is a React/Vite client and Node.js/Express API for registration, sign-in,
and a profile dashboard. Registration stores profile images in a private S3
bucket. PostgreSQL stores account data, passwords are bcrypt-hashed, and the
API returns short-lived presigned image URLs.

## Current Docker Compose deployment

The included Compose stack is a single-host practice deployment:

- The Vite client listens on port `5173` and proxies `/api` to the API container.
- The API listens on port `4000` and connects to the Compose PostgreSQL service
  named `db`.
- PostgreSQL data persists in the `postgres_data` Docker volume.
- The API uses the EC2 instance role for S3 access; do not put AWS access keys in
  the environment file.

Jenkins builds `orbit-client` and `orbit-server` images tagged with the Jenkins
build number, pushes them to Docker Hub, then pulls and starts that tag on the
Jenkins agent labeled `worker-node`. That agent must be the Docker host intended
to run the Compose stack. Configure the Jenkins credential `dockerHubCred` as a
Docker Hub username and access token. Create `/home/ubuntu/secrets/orbit.env` on
that host and restrict its permissions; Jenkins reads it for Compose variable
substitution, and the API container reads it as its environment file.

For this Compose deployment, set at least these values in `orbit.env`:

```env
NODE_ENV=production
HOST=0.0.0.0
PORT=4000

DB_HOST=db
DB_PORT=5432
DB_NAME=orbit
DB_USER=orbit_app
DB_PASSWORD=REPLACE_WITH_A_LONG_RANDOM_PASSWORD
DB_SSL=false
DB_SSL_CA_FILE=
DB_POOL_MAX=5

JWT_SECRET=REPLACE_WITH_A_RANDOM_SECRET_AT_LEAST_32_BYTES
JWT_EXPIRES_IN=1h

AWS_REGION=ap-southeast-2
S3_BUCKET_NAME=REPLACE_WITH_YOUR_PRIVATE_BUCKET_NAME
PROFILE_URL_EXPIRES_SECONDS=3600
CORS_ORIGIN=http://YOUR_SERVER_PUBLIC_IP:5173
```

Use a unique random `DB_PASSWORD` and `JWT_SECRET`. The Compose client proxies
API calls, so normal browser requests are same-origin and do not depend on CORS;
`CORS_ORIGIN` should still match the browser-visible client origin if the API is
called directly. If you change the client port or use a domain, update the
published port in `compose.yaml` and this origin accordingly.

The server's `DB_HOST` must be `db` for this Compose stack. The local development
template at `server/.env.example` uses `localhost` because the API can instead
be run directly on the developer machine.

## API

- `POST /api/auth/register` - multipart fields `username`, `password`, and
  `profilePicture`; creates an account and returns a JWT and safe profile.
- `POST /api/auth/login` - JSON `{ "username": "...", "password": "..." }`.
- `GET /api/me` - requires `Authorization: Bearer <token>`.
- `GET /health` - API health check.

Usernames are case-insensitive, 3-32 characters, and unique. Passwords must be
at least 8 characters. Profile images must be JPEG, PNG, WebP, or GIF and no
larger than 5 MB.

## Local development

1. Create a PostgreSQL database and update `server/.env` with `DB_HOST=localhost`.
2. Configure AWS credentials with an AWS CLI profile, then set `AWS_PROFILE`,
   `AWS_REGION`, and `S3_BUCKET_NAME` in `server/.env`.
3. Start the API:

   ```powershell
   Set-Location server
   npm install
   npm run db:init
   npm run dev
   ```

4. In another terminal, start the client:

   ```powershell
   Set-Location client
   npm install
   npm run dev
   ```

Open the Vite URL (usually `http://localhost:5173`). The Vite development server
proxies `/api` to `localhost:4000` by default.

## Alternative production AWS architecture

The Jenkins Compose deployment above is separate from a scalable AWS layout.
For production, the client can be built and served by Nginx on a public-subnet
frontend, with `/api` proxied to an internal Application Load Balancer. The ALB
can distribute requests across API instances in private subnets, with RDS
PostgreSQL and a private S3 bucket. This layout requires replacing the Compose
database with RDS configuration and deploying the static client and API through
an AWS-specific process; the current Jenkins Compose pipeline does not create
that infrastructure.

For the production layout, enable TLS validation for RDS, use a restricted IAM
instance role for S3 access, keep the bucket's Block Public Access enabled, and
store database passwords and JWT secrets in AWS Secrets Manager or Systems
Manager Parameter Store. Do not bake secrets into images or commit `.env` files.
