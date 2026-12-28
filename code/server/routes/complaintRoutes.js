import { Router } from "express";
import { authenticate, authorize, requireActiveUser } from "../middleware/auth.js";
import { uploadEvidence } from "../middleware/upload.js";
import { createComplaint, listComplaints, getComplaint, verifyComplaint, assignComplaint, updateProgress, reviewResolution, submitFeedback, reopenComplaint } from "../controllers/complaintController.js";
import Department from "../models/Department.js";
import User from "../models/User.js";

const router = Router();
router.use(authenticate, requireActiveUser);
router.post("/", authorize("Citizen"), (req, res, next) => uploadEvidence(req, res, err => err ? res.status(400).json({ success: false, message: err.message }) : next()), createComplaint);
router.get("/", listComplaints);
router.get("/departments", authorize("Municipal Officer", "Administrator"), async (_req, res) => res.json({ success: true, data: await Department.find({ active: true }).sort({ name: 1 }) }));
router.get("/workers", authorize("Municipal Officer", "Administrator"), async (req, res) => {
  const query = { role: "Field Worker", active: true };
  if (req.query.department) query.department = req.query.department;
  res.json({ success: true, data: await User.find(query).select("name email department").populate("department", "name").sort({ name: 1 }) });
});
router.get("/:id", getComplaint);
router.patch("/:id/verify", authorize("Municipal Officer"), verifyComplaint);
router.patch("/:id/assign", authorize("Municipal Officer"), assignComplaint);
router.patch("/:id/progress", authorize("Field Worker"), (req, res, next) => uploadEvidence(req, res, err => err ? res.status(400).json({ success: false, message: err.message }) : next()), updateProgress);
router.patch("/:id/review-resolution", authorize("Municipal Officer"), reviewResolution);
router.post("/:id/feedback", authorize("Citizen"), submitFeedback);
router.post("/:id/reopen", authorize("Citizen"), reopenComplaint);
export default router;
