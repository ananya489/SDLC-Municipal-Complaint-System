import Complaint from "../models/Complaint.js";
import User from "../models/User.js";
import Department from "../models/Department.js";
import Notification from "../models/Notification.js";

export async function dashboard(req, res) {
  const role = req.auth.role;
  let stats = {};
  if (role === "Citizen") {
    const complaints = await Complaint.find({ citizen: req.auth.userId }).sort({ createdAt: -1 }).limit(10);
    stats = {
      total: await Complaint.countDocuments({ citizen: req.auth.userId }),
      pending: await Complaint.countDocuments({ citizen: req.auth.userId, status: { $in: ["Submitted", "Under Review", "Verified", "Assigned", "In Progress", "Resolution Submitted", "Reopened", "Overdue"] } }),
      inProgress: await Complaint.countDocuments({ citizen: req.auth.userId, status: { $in: ["Assigned", "In Progress", "Resolution Submitted", "Reopened", "Overdue"] } }),
      resolved: await Complaint.countDocuments({ citizen: req.auth.userId, status: { $in: ["Resolved", "Closed"] } }),
      recent: complaints
    };
  } else if (role === "Municipal Officer") {
    stats = {
      submitted: await Complaint.countDocuments({ status: "Submitted" }),
      verification: await Complaint.countDocuments({ status: "Under Review" }),
      assigned: await Complaint.countDocuments({ status: "Assigned" }),
      pendingResolution: await Complaint.countDocuments({ status: "Resolution Submitted" }),
      overdue: await Complaint.countDocuments({ status: "Overdue" }),
      departmentStats: await Complaint.aggregate([{ $match: { department: { $ne: null } } }, { $group: { _id: "$department", count: { $sum: 1 } } }])
    };
  } else if (role === "Field Worker") {
    const query = { assignedWorker: req.auth.userId };
    stats = {
      assigned: await Complaint.countDocuments(query),
      inProgress: await Complaint.countDocuments({ ...query, status: "In Progress" }),
      completed: await Complaint.countDocuments({ ...query, status: { $in: ["Resolved", "Closed"] } }),
      overdue: await Complaint.countDocuments({ ...query, status: "Overdue" })
    };
  } else {
    stats = {
      users: await User.countDocuments(),
      complaints: await Complaint.countDocuments(),
      departments: await Department.countDocuments(),
      unreadNotifications: await Notification.countDocuments({ recipient: req.auth.userId, read: false }),
      departmentStats: await Complaint.aggregate([{ $match: { department: { $ne: null } } }, { $group: { _id: "$department", count: { $sum: 1 } } }])
    };
  }
  res.json({ success: true, data: stats });
}
