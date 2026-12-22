import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "ubt_token";
const MAX_AGE = 7 * 24 * 60 * 60;
const HEADER = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");

export function hashPassword(password) {
    const salt = randomBytes(16).toString("hex");
    return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password, passwordHash) {
    if (typeof password !== "string" || !/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(passwordHash)) {
        return false;
    }
    const [salt, digest] = passwordHash.split(":");
    return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(digest, "hex"));
}

function sign(data) {
    const secret = process.env.AUTH_SECRET || "unread-book-tracker-demo-secret";
    return createHmac("sha256", secret).update(data).digest("base64url");
}

export function createToken(userId) {
    const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
    const payload = Buffer.from(JSON.stringify({ sub: userId, exp })).toString("base64url");
    const data = `${HEADER}.${payload}`;
    return `${data}.${sign(data)}`;
}

export function verifyToken(token) {
    if (typeof token !== "string") return null;
    const parts = token.split(".");
    const [header, payload, signature] = parts;
    if (parts.length !== 3 || header !== HEADER || !payload) return null;

    const expected = Buffer.from(sign(`${header}.${payload}`));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

    try {
        const { sub, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
        if (typeof sub !== "string" || !Number.isInteger(exp) || exp <= Date.now() / 1000) {
            return null;
        }
        return sub;
    } catch {
        return null;
    }
}

export function parseCookies(req) {
    const cookies = Object.create(null);
    for (const pair of (req.headers.cookie || "").split(";")) {
        const separator = pair.indexOf("=");
        if (separator < 1) continue;
        const key = pair.slice(0, separator).trim();
        const value = pair.slice(separator + 1).trim();
        try {
            cookies[key] = decodeURIComponent(value);
        } catch {
            cookies[key] = value;
        }
    }
    return cookies;
}

export function setAuthCookie(res, token) {
    res.setHeader("Set-Cookie", `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${MAX_AGE}`);
}

export function clearAuthCookie(res) {
    res.setHeader("Set-Cookie", `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
}

export function serializeUser({ id, username, name, gender, age, dailyCapacity, createdAt }) {
    return { id, username, name, gender, age, dailyCapacity, createdAt };
}
