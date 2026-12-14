const mongoose = require("mongoose");
const knowledgeBaseSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  departmentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Department" }],
  allowedUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true, collection: "knowledgebases" });
knowledgeBaseSchema.index({ organizationId: 1, name: 1 }, { unique: true });
module.exports = mongoose.model("KnowledgeBase", knowledgeBaseSchema);
