import { Router } from "express";
import { authenticate, authorize, requireActiveUser } from "../middleware/auth.js";
import { listUsers, createUser, updateUser, listDepartments, saveDepartment, complaintOverview } from "../controllers/adminController.js";
import { reports } from "../controllers/reportController.js";

const router = Router();
router.use(authenticate, requireActiveUser, authorize("Administrator"));
router.get("/users", listUsers);
router.post("/users", createUser);
router.patch("/users/:id", updateUser);
router.get("/departments", listDepartments);
router.post("/departments", saveDepartment);
router.patch("/departments/:id", saveDepartment);
router.get("/complaints", complaintOverview);
router.get("/reports", reports);
export default router;
