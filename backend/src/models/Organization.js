const mongoose = require("mongoose");
const organizationSchema = new mongoose.Schema({
  organizationName: { type: String, required: true, trim: true },
  domain: { type: String, trim: true, lowercase: true, default: "" },
  subscriptionPlan: { type: String, enum: ["free", "pro", "enterprise"], default: "free" },
  settings: { type: mongoose.Schema.Types.Mixed, default: {} },
  status: { type: String, enum: ["Active", "Inactive"], default: "Active" }
}, { timestamps: true, collection: "organizations" });
module.exports = mongoose.model("Organization", organizationSchema);
