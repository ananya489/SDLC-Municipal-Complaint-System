import { Router } from "express";
import { authenticate, requireActiveUser } from "../middleware/auth.js";
import { dashboard } from "../controllers/dashboardController.js";
const router = Router();
router.get("/", authenticate, requireActiveUser, dashboard);
export default router;
