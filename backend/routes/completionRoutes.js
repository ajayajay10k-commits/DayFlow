import { randomUUID } from "node:crypto";
import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validationMiddleware.js";
import { deleteCompletion, listCompletions, setHabitCompletion, updateCompletion } from "../controllers/completionController.js";

const router = Router();
router.use((req, res, next) => {
  req.id = randomUUID();
  res.setHeader("X-Request-ID", req.id);
  next();
});
router.use(authMiddleware);
router.get("/", listCompletions);
router.post("/", validateBody(["habitId", "date"]), setHabitCompletion);
router.put("/:id", updateCompletion);
router.delete("/:id", deleteCompletion);
export default router;
