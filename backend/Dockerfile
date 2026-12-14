FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev && npm install --no-save --omit=dev nodemailer@7
COPY . .
RUN mkdir -p /uploads
EXPOSE 5000
CMD ["npm", "start"]
