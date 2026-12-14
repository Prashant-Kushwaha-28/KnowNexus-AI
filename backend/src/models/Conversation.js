const mongoose = require("mongoose");
const conversationSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, default: "New conversation" },
  knowledgeBaseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeBase" }]
}, { timestamps: true, collection: "conversations" });
module.exports = mongoose.model("Conversation", conversationSchema);
