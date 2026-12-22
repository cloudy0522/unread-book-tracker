import { prisma } from "../db.js";
import { COOKIE_NAME, parseCookies, verifyToken } from "../lib/auth.js";

export default async function requireAuth(req, res, next) {
    const bearer = req.headers.authorization?.match(/^Bearer\s+(\S+)$/i);
    const userId = verifyToken(parseCookies(req)[COOKIE_NAME] || bearer?.[1]);
    const user = userId && await prisma.user.findUnique({
        where: { id: userId },
        omit: { passwordHash: true },
    });
    if (!user) {
        return res.status(401).json({ message: "로그인이 필요합니다." });
    }
    req.user = user;
    next();
}
