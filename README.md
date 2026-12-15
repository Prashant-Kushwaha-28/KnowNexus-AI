# Enterprise AI Knowledge Assistant – RAG-Based Platform

This is a repair of the supplied project, not a replacement template. The assignment's page 19–21 directory hierarchy, existing React pages, Tailwind classes and CommonJS backend are retained. See REVIEW.md for remaining assignment requirements.

## Requirements
Node.js 22, npm, Docker Desktop (running), VS Code. Internet is needed for npm and Docker image downloads. OpenAI key is optional for local extractive mode.

## Option A: Run frontend and backend separately (recommended for development)
Open the extracted `enterprise-rag-platform` folder in VS Code. Copy `.env.example` to `.env` at the root. Set a random JWT secret (at least 32 characters), and configure MongoDB and optional OpenAI credentials. Never commit `.env`. Vite reads root VITE_ variables in development.

From the root terminal:

```sh
docker compose up -d mongo redis
```

Terminal 1 (backend):
```sh
cd backend
npm install
npm run dev
```
Check http://localhost:5000/api/health.

Terminal 2 (worker), starting from root:
```sh
cd backend
npm run worker
```
The worker shares backend dependencies and absolute upload directory. Do not run a second worker unless intentional.

Terminal 3 (frontend), starting from root:
```sh
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Vite proxies `/api` to port 5000. No root npm install is needed.

## Option B: Entire Docker stack
Stop local backend/frontend/worker first. From root:
```sh
docker compose up --build -d
docker compose ps
docker compose logs -f backend worker
```
Open http://localhost:8080. Grafana: http://localhost:3000 (change default credentials before deployment). Stop with `docker compose down` (does not delete named volumes).

## Environment
- `MONGODB_URI`: local MongoDB connection; Docker overrides it with its service hostname.
- `REDIS_URL`: local Redis connection; Docker overrides it with its service hostname.
- `JWT_SECRET`: generated local secret, replace for deployment.
- `OPENAI_API_KEY`: blank means local hashed embeddings and extractive answers, not an LLM.
- `EMBEDDING_MODEL`, `CHAT_MODEL`: used when OpenAI key is supplied. Reprocess every document when switching embedding modes/models; old vectors are incompatible.
- `SUPER_ADMIN_*`: set password (12+ characters) before seeding. No default admin password.
- `UPLOAD_DIR`: optional absolute path; defaults to backend/uploads locally and /uploads in Docker.
- `VITE_API_URL`: /api; `VITE_PROXY_TARGET`: http://localhost:5000.

## First use
Register an employee using the login screen registration option, then create a new organization from Organizations to become its admin. Create a knowledge base, upload a text file containing your sample policy, wait for Completed, open AI Assistant, select the knowledge base and ask about paid leave. Check citations. Create an employee from Team & Roles and test access restrictions. For platform admin, set root env values then run `npm run seed:admin` from backend (Docker: `docker compose exec backend npm run seed:admin`).

## Structure and execution flow
- frontend/src/components: shared cards and route guard; pages: existing module screens; layouts: sidebar and routing; services: Axios and refresh; store: Zustand session; hooks: data loading.
- backend/index.js: startup; src/app.js: Express middleware and route mounting; config: environment, MongoDB, Redis and permissions; routes: endpoint definitions; controllers: request logic; models: Mongoose schemas; middleware: auth, upload and errors; services: roles, audit and knowledge access; utils: response and tokens.
- backend/src/rag/ingestion: PDF page extraction, DOCX and text; chunking: 1000 characters with 180 overlap; embeddings: OpenAI or local; retrieval: completed documents and authorized KBs; reranking: cosine and keyword scores; generation: grounded answer and source references.
- worker/jobs/documents.js starts BullMQ; worker/processors/document.js updates document status and indexes chunks.
- infrastructure: Nginx reverse proxy, Prometheus metrics, Grafana datasource and Loki configuration. GitHub Actions contains CI and optional ECS deployment steps.

Request flow: React -> Axios -> Express routes -> authentication/permissions -> controller -> Mongoose or RAG. Upload flow: Multer -> Document record -> BullMQ -> worker -> extraction -> chunking -> embeddings -> MongoDB. Chat flow: authorized KB filter -> completed document filter -> vector/keyword scoring -> answer -> saved messages and sources.

## Tests
From root: `node --test backend/tests/core.test.js` (no dependencies required). After installs: `cd backend` then `npm test` and `npm run lint`; from frontend `npm run build` and `npm run lint`. From root `node tests/check-source.cjs` checks JSX syntax and imports after frontend install. With Docker running, `node smoke.mjs` tests API workflow and cross-tenant restrictions; it creates test organizations. For local development set `BASE_URL=http://localhost:5000/api` (PowerShell: `$env:BASE_URL="http://localhost:5000/api"`) before running smoke. See TEST-RESULTS.txt for actual execution status.

## Troubleshooting
- Missing package.json: use the frontend directory, not project root.
- Failed to resolve imports: install frontend packages; root App delegates to layouts/App.
- Blank/unformatted UI: use Vite, not Live Server; Tailwind Vite plugin and style.css import are configured.
- ECONNREFUSED 5000: start backend and check health; verify Mongo and Redis containers.
- Mongo/Redis port already in use: stop duplicate local services or adjust ports and env together.
- Upload stays Queued: start worker and inspect logs; both processes must share upload storage.
- 401 after old session: sign out or clear rag-auth in browser localStorage and log in again.
- npm registry errors: verify network access to registry.npmjs.org; do not delete backend lockfile unnecessarily.

## Limitations
Not a fully verified production deployment. Dependency install, browser build, database integration, Docker and AWS were not executable in the repair environment. Atlas Vector Search, forgot-password email, streaming, advanced quotas, full monitoring and other assignment items remain incomplete; see COVERAGE.md. Local mode uses lexical hashing, not semantic model embeddings. Do not expose this development stack publicly without security review, HTTPS, managed secrets and service authentication.
"# KnowNexus-AI" 
"# KnowNexus-AI" 
