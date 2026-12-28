import mongoose from "mongoose";

export const COMPLAINT_STATUSES = [
  "Submitted", "Under Review", "Verified", "Rejected", "Assigned",
  "In Progress", "Resolution Submitted", "Resolved", "Closed",
  "Reopened", "Overdue"
];

const complaintSchema = new mongoose.Schema({
  complaintId: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  category: { type: String, enum: ["Garbage", "Road", "Water", "Drainage", "Street Light", "Other"], required: true },
  location: { type: String, required: true, trim: true, maxlength: 500 },
  evidence: [{ type: String }],
  citizen: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
  assignedWorker: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  status: { type: String, enum: COMPLAINT_STATUSES, default: "Submitted", index: true },
  priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
  deadline: { type: Date, default: null },
  officerRemarks: { type: String, trim: true, maxlength: 2000 },
  resolutionNotes: { type: String, trim: true, maxlength: 3000 },
  resolutionEvidence: [{ type: String }],
  reopenedReason: { type: String, trim: true, maxlength: 2000 }
}, { timestamps: true });

complaintSchema.index({ status: 1, createdAt: -1 });
export default mongoose.model("Complaint", complaintSchema);
