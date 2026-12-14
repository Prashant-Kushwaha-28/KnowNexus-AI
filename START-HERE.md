# Updated project — local Windows setup

Keep your original folder and database backup. Extract this ZIP separately, then copy your original root `.env` privately into the extracted project. Do not commit it. The ZIP contains `.env.example`, not live credentials. Rotate credentials previously shared. Preserve existing uploads and original absolute storage paths; if you move the project, existing database paths may need migration.

## CMD commands

From project root: `docker compose up -d redis`.

Backend: `cd backend`, `npm ci`, `npm run setup:mail`, `npm run lint`, `npm test`, `npm run dev`.

Separate terminal in backend: `npm run worker`.

Frontend: `cd frontend`, `npm ci`, `npm run dev`. Open http://localhost:5173.

Existing Atlas database: no reseeding required if super admin exists. For a fresh database use `npm run seed:admin` after setting seed credentials. MongoDB transactions require a replica set (Atlas supports them). For local Mongo use the compose mongo service and correct connection string. If Windows Atlas SRV DNS fails, set `MONGO_DNS_SERVERS=8.8.8.8,8.8.4.4` in root env.

## Root env

Keep MongoDB, JWT, Redis and upload settings from your existing environment. Set GEMINI_API_KEY, EMBEDDING_MODEL=gemini-embedding-001, CHAT_MODEL=gemini-2.5-flash-lite (verify model availability in your Google account), WORKER_CONCURRENCY=1. Configure SMTP_HOST=smtp.gmail.com, SMTP_PORT=587, SMTP_SECURE=false, SMTP_USER, SMTP_PASS (Gmail app password), MAIL_FROM and PUBLIC_FRONTEND_URL=http://localhost:5173. Docker deployment should set PUBLIC_FRONTEND_URL to its public frontend URL. No permanent passwords are sent by email.

Nodemailer installation is a separate setup command because npm registry DNS was unavailable in the review environment; existing dependency lock remains intact. Dockerfiles install it separately. Email failures are reported for membership decisions and account creation; password reset uses a generic response to avoid exposing account existence. Existing access tokens issued in the same second as a password change may survive until expiry; refresh tokens are revoked.

## Test sequence

1. Log in as each of the four roles. Super admin has no document or KB permissions. All roles have My profile and change password.
2. Register an employee, choose Join organization, submit a request. Admin approves in Join requests. Employee refreshes status or signs in again. Admin can assign department through existing Team page. Only one pending request per employee is allowed. Existing create-own-organization option remains.
3. Create a user and verify email delivery. Test forgot password link and reset. Check SMTP configuration if delivery fails.
4. Reprocess one synthetic PDF, check Completed and document_chunks.metadata.embeddingModel=gemini-embedding-001, dimensions 768. Ask a known question, verify citations. Reprocess remaining documents. Old vectors are incompatible. Gemini sends document text to Google; use synthetic data until privacy terms are approved.

## Validation and limitations

Backend/worker syntax passed, 15 core tests passed (including two mocked Gemini calls), 19 frontend JS/JSX files transpiled without syntax errors. Full npm install/build, live Atlas, Redis, Gemini, SMTP, browser and end-to-end tests were not possible in this environment. Model availability and API quota are not verified. No guarantee of error-free runtime. Role-specific dashboard and sidebar share reusable layout, not four duplicated layouts. Existing monitoring and assignment gaps (Atlas vector search, streaming, Loki collection, deployment) are not completed by this update.
