import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import { getTodayGoals, recalculateTodayGoals, toggleGoalDone } from "../services/goalService.ts";

const router = express.Router();
router.use(requireAuth);

router.get("/today", async (req, res) => {
    return res.json(await getTodayGoals(req.user.id));
});

router.post("/recalculate", async (req, res) => {
    return res.json(await recalculateTodayGoals(req.user.id));
});

router.patch("/:id/toggle", async (req, res) => {
    const result = await toggleGoalDone(req.user.id, req.params.id);
    if (!result) return res.status(404).json({ message: "독서 목표를 찾을 수 없습니다." });
    return res.json(result);
});

export default router;
