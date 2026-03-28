import { Router } from "express";
import { triggerSync } from "@/controllers/sync.controller";

const router = Router();
router.post("/sync", triggerSync);
export default router;
