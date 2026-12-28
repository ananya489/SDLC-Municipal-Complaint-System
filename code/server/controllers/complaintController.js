import Complaint from "../models/Complaint.js";
import StatusHistory from "../models/StatusHistory.js";
import Notification from "../models/Notification.js";
import Feedback from "../models/Feedback.js";
import Department from "../models/Department.js";
import User from "../models/User.js";
import { validateComplaint } from "../validators/complaintValidator.js";
import { updateComplaintStatus } from "../services/statusService.js";
import { analyzeComplaint } from "../services/aiService.js";

function newComplaintId() {
  return `MCMS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
}

export async function createComplaint(req, res) {
  const validation = validateComplaint(req.body);
  if (!validation.valid) return res.status(400).json({ success: false, message: "Validation failed", errors: validation.errors });
  const evidence = (req.files || []).map(file => `/uploads/${file.filename}`);
  const ai = await analyzeComplaint(req.body);
  const complaint = await Complaint.create({
    complaintId: newComplaintId(), ...req.body, evidence, citizen: req.auth.userId,
    priority: ai.suggestedPriority
  });
  await StatusHistory.create({ complaint: complaint._id, previousStatus: "Submitted", newStatus: "Submitted", updatedBy: req.auth.userId, remarks: "Complaint submitted" });
  await Notification.create({ recipient: req.auth.userId, complaint: complaint._id, type: "ComplaintSubmitted", message: `Complaint ${complaint.complaintId} was submitted successfully.` });
  res.status(201).json({ success: true, data: { complaint, ai } });
}

export async function listComplaints(req, res) {
  const query = {};
  if (req.auth.role === "Citizen") query.citizen = req.auth.userId;
  if (req.auth.role === "Field Worker") query.assignedWorker = req.auth.userId;
  if (req.query.status) query.status = req.query.status;
  if (req.query.category) query.category = req.query.category;
  if (req.query.search) query.$or = [{ complaintId: new RegExp(req.query.search, "i") }, { title: new RegExp(req.query.search, "i") }];
  const complaints = await Complaint.find(query).populate("citizen", "name email").populate("department", "name").populate("assignedWorker", "name email").sort({ createdAt: -1 });
  res.json({ success: true, data: complaints });
}

export async function getComplaint(req, res) {
  const complaint = await Complaint.findById(req.params.id).populate("citizen", "name email").populate("department", "name").populate("assignedWorker", "name email");
  if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
  if (req.auth.role === "Citizen" && complaint.citizen._id.toString() !== req.auth.userId) return res.status(403).json({ success: false, message: "You can access only your own complaints" });
  if (req.auth.role === "Field Worker" && complaint.assignedWorker?._id.toString() !== req.auth.userId) return res.status(403).json({ success: false, message: "You can access only assigned tasks" });
  const history = await StatusHistory.find({ complaint: complaint._id }).populate("updatedBy", "name role").sort({ createdAt: 1 });
  const feedback = await Feedback.findOne({ complaint: complaint._id });
  res.json({ success: true, data: { complaint, history, feedback } });
}

export async function verifyComplaint(req, res) {
  const { decision, remarks } = req.body;
  const nextStatus = decision === "reject" ? "Rejected" : "Verified";
  const complaint = await updateComplaintStatus({ complaintId: req.params.id, nextStatus, actorId: req.auth.userId, remarks });
  complaint.officerRemarks = remarks || "";
  await complaint.save();
  res.json({ success: true, data: complaint });
}

export async function assignComplaint(req, res) {
  const { departmentId, workerId, priority, deadline } = req.body;
  if (!departmentId || !workerId) return res.status(400).json({ success: false, message: "Department and field worker are required" });
  if (deadline && new Date(deadline) <= new Date()) return res.status(400).json({ success: false, message: "Deadline must be in the future" });
  const department = await Department.findById(departmentId);
  const worker = await User.findOne({ _id: workerId, role: "Field Worker", active: true });
  if (!department || !worker) return res.status(400).json({ success: false, message: "Invalid department or field worker" });
  if (worker.department && worker.department.toString() !== departmentId) return res.status(400).json({ success: false, message: "Worker is not mapped to the selected department" });
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
  complaint.department = departmentId;
  complaint.assignedWorker = workerId;
  complaint.priority = ["Low", "Medium", "High"].includes(priority) ? priority : complaint.priority;
  complaint.deadline = deadline ? new Date(deadline) : null;
  await complaint.save();
  const assigned = await updateComplaintStatus({ complaintId: complaint._id, nextStatus: "Assigned", actorId: req.auth.userId, remarks: `Assigned to ${worker.name}` });
  await Notification.create({ recipient: workerId, complaint: complaint._id, type: "ComplaintAssigned", message: `Complaint ${complaint.complaintId} was assigned to you.` });
  res.json({ success: true, data: assigned });
}

export async function updateProgress(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
  if (complaint.assignedWorker?.toString() !== req.auth.userId) return res.status(403).json({ success: false, message: "Complaint is not assigned to you" });
  const { status, remarks, resolutionNotes } = req.body;
  if (!["In Progress", "Resolution Submitted", "Overdue"].includes(status)) return res.status(400).json({ success: false, message: "Invalid field-worker status" });
  if (status === "Resolution Submitted" && !(req.files?.length || resolutionNotes)) return res.status(400).json({ success: false, message: "Resolution evidence or notes are required" });
  const updated = await updateComplaintStatus({ complaintId: complaint._id, nextStatus: status, actorId: req.auth.userId, remarks });
  if (resolutionNotes) updated.resolutionNotes = resolutionNotes;
  if (req.files?.length) updated.resolutionEvidence = req.files.map(file => `/uploads/${file.filename}`);
  await updated.save();
  res.json({ success: true, data: updated });
}

export async function reviewResolution(req, res) {
  const { decision, remarks } = req.body;
  const nextStatus = decision === "approve" ? "Resolved" : "In Progress";
  const complaint = await updateComplaintStatus({ complaintId: req.params.id, nextStatus, actorId: req.auth.userId, remarks });
  complaint.officerRemarks = remarks || "";
  await complaint.save();
  res.json({ success: true, data: complaint });
}

export async function submitFeedback(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
  if (complaint.citizen.toString() !== req.auth.userId) return res.status(403).json({ success: false, message: "Only the submitting citizen can provide feedback" });
  if (!["Resolved", "Closed"].includes(complaint.status)) return res.status(400).json({ success: false, message: "Feedback is available only after resolution" });
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
  const feedback = await Feedback.findOneAndUpdate(
    { complaint: complaint._id },
    { citizen: req.auth.userId, rating, comments: req.body.comments || "" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ success: true, data: feedback });
}

export async function reopenComplaint(req, res) {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found" });
  if (complaint.citizen.toString() !== req.auth.userId) return res.status(403).json({ success: false, message: "Only the submitting citizen can reopen this complaint" });
  if (!["Resolved", "Closed"].includes(complaint.status)) return res.status(400).json({ success: false, message: "Only resolved or closed complaints can be reopened" });
  if (!req.body.reason?.trim()) return res.status(400).json({ success: false, message: "Reopening reason is required" });
  complaint.reopenedReason = req.body.reason;
  await complaint.save();
  await updateComplaintStatus({ complaintId: complaint._id, nextStatus: "Reopened", actorId: req.auth.userId, remarks: req.body.reason });
  res.json({ success: true, data: complaint });
}
