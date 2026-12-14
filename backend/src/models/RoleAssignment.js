const mongoose = require("mongoose");
const roleAssignmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  roleId: { type: mongoose.Schema.Types.ObjectId, ref: "Role", required: true, index: true },
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null, index: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  status: { type: String, enum: ["Active", "Inactive"], default: "Active" }
}, { timestamps: true, collection: "role_assignments" });
roleAssignmentSchema.index({ userId: 1, organizationId: 1 }, { unique: true });
module.exports = mongoose.model("RoleAssignment", roleAssignmentSchema);
