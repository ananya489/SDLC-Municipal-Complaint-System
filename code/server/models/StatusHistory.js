import mongoose from "mongoose";

const statusHistorySchema = new mongoose.Schema({
  complaint: { type: mongoose.Schema.Types.ObjectId, ref: "Complaint", required: true, index: true },
  previousStatus: { type: String, required: true },
  newStatus: { type: String, required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  remarks: { type: String, trim: true, maxlength: 2000, default: "" }
}, { timestamps: true });

export default mongoose.model("StatusHistory", statusHistorySchema);
