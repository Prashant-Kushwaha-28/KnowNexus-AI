const mongoose = require("mongoose");
const messageSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
  role: { type: String, enum: ["user", "assistant", "system"], required: true },
  content: { type: String, required: true },
  sources: [{ documentId: String, documentName: String, pageNumber: Number, score: Number, content: String }],
  tokenUsage: { type: Number, default: 0 },
  responseTime: { type: Number, default: 0 },
  feedback: { type: String, enum: ["helpful", "not-helpful", null], default: null }
}, { timestamps: true, collection: "messages" });
module.exports = mongoose.model("Message", messageSchema);
