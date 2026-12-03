import express from "express";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import router from "./routes/sandbox.routes.js";
const app= express();
app.use(express.json());
app.use(morgan("dev"));
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use("/api/sandbox",router);

export default app;