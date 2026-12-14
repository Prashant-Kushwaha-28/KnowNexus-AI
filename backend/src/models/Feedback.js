const mongoose = require("mongoose");
const feedbackSchema = new mongoose.Schema({
  messageId: { type: mongoose.Schema.Types.ObjectId, ref: "Message", required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  rating: { type: String, enum: ["helpful", "not-helpful"], required: true },
  comments: { type: String, default: "" }
}, { timestamps: true, collection: "feedback" });
module.exports = mongoose.model("Feedback", feedbackSchema);
