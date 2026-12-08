import express from "express";
import booksRouter from "./routes/books.js";

const app = express();

app.use(express.json());
app.use("/api/books", booksRouter);

app.listen(3000, () => {
    console.log("localhost:3000에서 실행중");
})