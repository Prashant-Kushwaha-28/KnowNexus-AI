const mongoose = require("mongoose");
const departmentSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  departmentName: { type: String, required: true, trim: true }
}, { timestamps: true, collection: "departments" });
departmentSchema.index({ organizationId: 1, departmentName: 1 }, { unique: true });
module.exports = mongoose.model("Department", departmentSchema);
