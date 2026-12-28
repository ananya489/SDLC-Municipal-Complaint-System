import Complaint, { COMPLAINT_STATUSES } from "../models/Complaint.js";
import StatusHistory from "../models/StatusHistory.js";
import Notification from "../models/Notification.js";

export const TRANSITIONS = {
  Submitted: ["Under Review", "Verified", "Rejected"],
  "Under Review": ["Verified", "Rejected"],
  Verified: ["Assigned", "Rejected"],
  Rejected: [],
  Assigned: ["In Progress", "Overdue", "Reopened"],
  "In Progress": ["Resolution Submitted", "Overdue", "Reopened"],
  "Resolution Submitted": ["Resolved", "In Progress", "Reopened"],
  Resolved: ["Closed", "Reopened"],
  Closed: [],
  Reopened: ["Under Review", "Assigned", "In Progress"],
  Overdue: ["Assigned", "In Progress", "Resolution Submitted", "Reopened"]
};

export function validateComplaintStatus(current, next) {
  if (!COMPLAINT_STATUSES.includes(next)) return false;
  return (TRANSITIONS[current] || []).includes(next);
}

export async function updateComplaintStatus({ complaintId, nextStatus, actorId, remarks = "" }) {
  const complaint = await Complaint.findById(complaintId);
  if (!complaint) {
    const error = new Error("Complaint not found"); error.status = 404; throw error;
  }
  if (!validateComplaintStatus(complaint.status, nextStatus)) {
    const error = new Error(`Invalid status transition: ${complaint.status} -> ${nextStatus}`); error.status = 400; throw error;
  }
  const previousStatus = complaint.status;
  complaint.status = nextStatus;
  await complaint.save();
  await StatusHistory.create({ complaint: complaint._id, previousStatus, newStatus: nextStatus, updatedBy: actorId, remarks });
  await Notification.create({
    recipient: complaint.citizen,
    complaint: complaint._id,
    type: "ComplaintStatusChanged",
    message: `Complaint ${complaint.complaintId} status changed from ${previousStatus} to ${nextStatus}.`
  });
  return complaint;
}
