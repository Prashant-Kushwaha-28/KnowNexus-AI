FROM node:22-bookworm-slim

WORKDIR /app

COPY backend/package*.json ./backend/

RUN cd backend && npm install --omit=dev && npm install --no-save --omit=dev nodemailer@7

COPY backend ./backend

COPY worker ./worker

CMD ["node", "worker/jobs/documents.js"]