import { Router } from "express";
import { authenticate, requireActiveUser } from "../middleware/auth.js";
import { listNotifications, markRead } from "../controllers/notificationController.js";

const router = Router();
router.use(authenticate, requireActiveUser);
router.get("/", listNotifications);
router.patch("/read", markRead);
router.patch("/:id/read", markRead);
export default router;
