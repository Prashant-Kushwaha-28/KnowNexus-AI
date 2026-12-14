const mongoose = require("mongoose");
const documentSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  knowledgeBaseId: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeBase", required: true, index: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  originalName: { type: String, required: true },
  storagePath: { type: String, required: true, select: false },
  fileType: { type: String, required: true },
  fileSize: { type: Number, required: true },
  category: { type: String, default: "" },
  version: { type: Number, default: 1 },
  processingStatus: { type: String, enum: ["Uploaded", "Queued", "Extracting Text", "Chunking", "Generating Embeddings", "Indexing", "Completed", "Failed"], default: "Uploaded" },
  processingError: { type: String, default: "" }
}, { timestamps: true, collection: "documents" });
documentSchema.index({ organizationId: 1, knowledgeBaseId: 1, processingStatus: 1 });
module.exports = mongoose.model("Document", documentSchema);
