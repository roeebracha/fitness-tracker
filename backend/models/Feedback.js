const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: String, enum: ["up", "down"], required: true },
    // The answer being rated, plus the question that produced it, so a
    // thumbs-down can be read back with enough context to act on.
    answer: { type: String, required: true, trim: true, maxlength: 10000 },
    question: { type: String, trim: true, maxlength: 10000, default: "" },
  },
  { timestamps: true },
);

feedbackSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Feedback", feedbackSchema);
