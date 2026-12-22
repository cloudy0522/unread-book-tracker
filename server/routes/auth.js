import express from "express";
import { prisma } from "../db.js";
import {
    clearAuthCookie, createToken, hashPassword, serializeUser, setAuthCookie, verifyPassword,
} from "../lib/auth.js";
import requireAuth from "../middleware/requireAuth.js";

const router = express.Router();
const invalidUsername = "아이디는 3~30자의 영문, 숫자, 밑줄(_)만 사용할 수 있습니다.";
const duplicateUsername = "이미 사용 중인 아이디입니다.";

function parseUsername(value) {
    const username = typeof value === "string" ? value.trim() : "";
    return /^[a-zA-Z0-9_]{3,30}$/.test(username) ? username : null;
}

function findUsername(username) {
    return prisma.user.findUnique({ where: { username }, select: { id: true } });
}

function parseProfile(body, signup = false) {
    const { name, gender, age, dailyCapacity } = body;
    const data = {};
    if (signup || name !== undefined) {
        if (typeof name !== "string" || !name.trim() || name.trim().length > 50) {
            return { error: "이름은 1~50자로 입력해 주세요." };
        }
        data.name = name.trim();
    }
    if (gender !== undefined) {
        if (![null, "", "male", "female", "other"].includes(gender)) {
            return { error: "성별은 male, female, other 중 하나여야 합니다." };
        }
        data.gender = gender || null;
    }
    if (age !== undefined) {
        if (age !== null && age !== "" && (!Number.isInteger(age) || age < 1 || age > 150)) {
            return { error: "나이는 1~150 사이의 정수여야 합니다." };
        }
        data.age = age === "" ? null : age;
    }
    if (dailyCapacity !== undefined) {
        if (!Number.isInteger(dailyCapacity) || dailyCapacity < 1 || dailyCapacity > 2000) {
            return { error: "하루 독서량은 1~2000 사이의 정수여야 합니다." };
        }
        data.dailyCapacity = dailyCapacity;
    }
    return { data };
}

router.get("/check-username", async (req, res) => {
    const username = parseUsername(req.query.username);
    if (!username) {
        return res.json({ available: false, valid: false, message: invalidUsername });
    }
    const exists = await findUsername(username);
    return res.json({
        available: !exists,
        valid: true,
        message: exists ? duplicateUsername : "사용 가능한 아이디입니다.",
    });
});

router.post("/signup", async (req, res) => {
    const body = req.body ?? {};
    const username = parseUsername(body.username);
    if (!username) return res.status(400).json({ message: invalidUsername });
    const { password, passwordConfirm } = body;
    if (typeof password !== "string" || password.length < 6) {
        return res.status(400).json({ message: "비밀번호는 6자 이상이어야 합니다." });
    }
    if (passwordConfirm !== undefined && passwordConfirm !== password) {
        return res.status(400).json({ message: "비밀번호가 일치하지 않습니다." });
    }
    const { data, error } = parseProfile(body, true);
    if (error) return res.status(400).json({ message: error });
    if (await findUsername(username)) {
        return res.status(409).json({ message: duplicateUsername });
    }
    try {
        const user = await prisma.user.create({
            data: { ...data, username, passwordHash: hashPassword(password) },
        });
        setAuthCookie(res, createToken(user.id));
        return res.status(201).json({ message: "회원가입이 완료되었습니다.", user: serializeUser(user) });
    } catch (err) {
        if (err.code === "P2002") return res.status(409).json({ message: duplicateUsername });
        throw err;
    }
});

router.post("/login", async (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) {
        return res.status(400).json({ message: "아이디와 비밀번호를 모두 입력해 주세요." });
    }
    const user = await prisma.user.findUnique({ where: { username: username.trim() } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ message: "아이디 또는 비밀번호가 올바르지 않습니다." });
    }
    setAuthCookie(res, createToken(user.id));
    return res.json({ message: "로그인되었습니다.", user: serializeUser(user) });
});

router.post("/logout", (req, res) => {
    clearAuthCookie(res);
    return res.json({ message: "로그아웃되었습니다." });
});

router.get("/me", requireAuth, (req, res) => {
    return res.json({ user: serializeUser(req.user) });
});

router.patch("/me", requireAuth, async (req, res) => {
    const { data, error } = parseProfile(req.body ?? {});
    if (error) return res.status(400).json({ message: error });
    const updated = await prisma.user.update({ where: { id: req.user.id }, data });
    return res.json({ message: "회원 정보가 수정되었습니다.", user: serializeUser(updated) });
});

export default router;
