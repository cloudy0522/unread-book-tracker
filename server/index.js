import { existsSync } from "node:fs";
import { join } from "node:path";
import express from "express";
import authRouter from "./routes/auth.js";
import booksRouter from "./routes/books.js";
import goalsRouter from "./routes/goals.js";

const app = express();
const origins = new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    process.env.CLIENT_ORIGIN,
]);

app.use((req, res, next) => {
    const origin = req.headers.origin;
    res.vary("Origin");
    if (origin && origins.has(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    }
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
});

app.use(express.json());
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/books", booksRouter);
app.use("/api/goals", goalsRouter);

function notFound(req, res) {
    return res.status(404).json({ message: "요청한 경로를 찾을 수 없습니다." });
}

app.use("/api", notFound);
const dist = join(import.meta.dirname, "../client/dist");
if (existsSync(dist)) {
    app.use(express.static(dist));
    if (existsSync(join(dist, "index.html"))) {
        app.get("/{*path}", (req, res) => res.sendFile("index.html", { root: dist }));
    }
}
app.use(notFound);

// 에러 처리 미들웨어
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err?.type === "entity.parse.failed") {
        return res.status(400).json({ message: "올바른 JSON 형식이 아닙니다." });
    }
    if (err?.type === "entity.too.large") {
        return res.status(413).json({ message: "요청 본문이 너무 큽니다." });
    }
    console.error("서버 오류:", err);
    return res.status(500).json({ message: "서버 오류가 발생했습니다." });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, (err) => {
    if (err) {
        if (err.code === "EADDRINUSE") {
            console.error(`포트 ${port}이 이미 다른 프로그램에서 사용 중입니다. 다른 포트로 실행하세요 (예: $env:PORT=3001; node server/index.js).`);
        } else {
            console.error("서버 시작 실패:", err);
        }
        process.exit(1);
    }
    console.log(`http://localhost:${port} 에서 실행중`);
});
