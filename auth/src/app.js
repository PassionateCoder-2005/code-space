import dotenv from "dotenv";
import express from "express";
import passport from "passport";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import {Strategy as GoogleStrategy} from "passport-google-oauth20";
import router from "./routes/auth.routes.js";
import cors from "cors";
const app = express();
app.use(express.json());
app.use(passport.initialize());
app.use(cookieParser());
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
}));
dotenv.config();
passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: "/api/auth/google/callback",
        },
        (accessToken, refreshToken, profile, done) => {           
         return  done(null, profile);
        }
    )
);
app.use("/api/auth",router);
app.get("/_status/healthz", (req, res) => {
    res.status(200).json({ status: "ok" });
});
app.get("/_status/readyz", (req, res) => {
    res.status(200).json({ status: "ready" });
});
export default app;