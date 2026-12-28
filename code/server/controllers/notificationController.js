import Notification from "../models/Notification.js";

export async function listNotifications(req, res) {
  const notifications = await Notification.find({ recipient: req.auth.userId }).populate("complaint", "complaintId status").sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data: notifications });
}

export async function markRead(req, res) {
  await Notification.updateMany({ recipient: req.auth.userId, _id: req.params.id ? req.params.id : { $exists: true } }, { read: true });
  res.json({ success: true, message: "Notifications marked as read" });
}
