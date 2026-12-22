import express from "express";
import booksRouter from "./routes/books.js";
import goalsRouter from "./routes/goals.js";

const app = express();

app.use(express.json());
app.use("/api/books", booksRouter);
app.use("/api/goals", goalsRouter);

// 이상한 경로로 요청이 올 때
app.use((req, res) => {
    return res.status(404).json({
        message: "요청한 경로를 찾을 수 없습니다.",
    });
});

// 에러 처리 미들웨어
app.use((err, req, res, next) => {
    if (err?.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "올바른 JSON 형식이 아닙니다.",
        });
    }
    if (err?.type === "entity.too.large") {
        return res.status(413).json({
            message: "요청 본문이 너무 큽니다.",
        });
    }
    console.error("서버 오류:", err);
    return res.status(500).json({
        message: "서버 오류가 발생했습니다.",
    });
})

app.listen(3000, () => {
    console.log("localhost:3000에서 실행중");
})