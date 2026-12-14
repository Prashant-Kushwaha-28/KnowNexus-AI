const mongoose = require("mongoose");
const documentChunkSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  knowledgeBaseId: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeBase", required: true, index: true },
  documentId: { type: mongoose.Schema.Types.ObjectId, ref: "Document", required: true, index: true },
  chunkIndex: { type: Number, required: true },
  content: { type: String, required: true },
  embedding: { type: [Number], default: [] },
  pageNumber: { type: Number, default: 1 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true, collection: "document_chunks" });
documentChunkSchema.index({ organizationId: 1, knowledgeBaseId: 1, documentId: 1, chunkIndex: 1 }, { unique: true });
module.exports = mongoose.model("DocumentChunk", documentChunkSchema);
