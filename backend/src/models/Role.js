const mongoose = require("mongoose");
const roleSchema = new mongoose.Schema({
  roleName: { type: String, required: true, unique: true, uppercase: true },
  description: { type: String, default: "" },
  permissions: { type: [String], default: [] },
  isSystemRole: { type: Boolean, default: true }
}, { timestamps: true, collection: "roles" });
module.exports = mongoose.model("Role", roleSchema);
