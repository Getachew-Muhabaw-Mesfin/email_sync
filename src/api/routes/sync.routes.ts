import { Router } from "express";
import { triggerSync } from "@/controllers/sync.controller";
import { validate } from "@/middleware/validate.middleware";
import { TriggerSyncSchema } from "@/validation/sync.schema";

const router = Router();
router.post("/sync",validate(TriggerSyncSchema), triggerSync);
export default router;
