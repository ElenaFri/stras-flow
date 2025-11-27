import { Router } from "express";
import { unlockApp } from "../middleware/authLock";

const router = Router();

router.post("/check", (req, res) => {
    const { username, password } = req.body;

    if (
        username === process.env.APP_USERNAME &&
        password === process.env.APP_PASSWORD
    ) {
        unlockApp();
        return res.json({ access: true });
    }

    return res.status(401).json({ access: false });
});

export default router;
