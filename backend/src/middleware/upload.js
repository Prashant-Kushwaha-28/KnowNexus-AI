const multer = require("multer");
const path = require("node:path");
const fs = require("node:fs");

const uploadPath = path.resolve(
  __dirname,
  "../../..",
  process.env.UPLOAD_DIR || "backend/uploads"
);
fs.mkdirSync(uploadPath, { recursive: true });

const allowedExtensions = [".pdf", ".docx", ".txt", ".csv", ".md"];

const storage = multer.diskStorage({
  destination: (req, file, callback) => callback(null, uploadPath),
  filename: (req, file, callback) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    callback(null, `${require("node:crypto").randomUUID()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      const error = new Error("Only PDF, DOCX, TXT, CSV and Markdown files are allowed");
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  }
});

module.exports = upload;
