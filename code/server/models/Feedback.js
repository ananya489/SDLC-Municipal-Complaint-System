import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema({
  complaint: { type: mongoose.Schema.Types.ObjectId, ref: "Complaint", required: true, unique: true },
  citizen: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comments: { type: String, trim: true, maxlength: 1000, default: "" }
}, { timestamps: true });

export default mongoose.model("Feedback", feedbackSchema);
