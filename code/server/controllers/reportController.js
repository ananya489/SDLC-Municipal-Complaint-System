import Complaint from "../models/Complaint.js";
import Feedback from "../models/Feedback.js";

export async function reports(_req, res) {
  const [status, category, feedback] = await Promise.all([
    Complaint.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
    Feedback.aggregate([{ $group: { _id: null, averageRating: { $avg: "$rating" }, count: { $sum: 1 } } }])
  ]);
  res.json({ success: true, data: { status, category, feedback: feedback[0] || { averageRating: 0, count: 0 } } });
}
