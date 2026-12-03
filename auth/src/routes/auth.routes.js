import {Router} from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import userModel from "../models/user.model.js";
import { sendNotification } from "../config/mq.js";

const router = Router();

// Route for Google OAuth authentication
router.get(
    "/google",
    passport.authenticate("google", {scope: ["profile", "email"]})
);

// Route for Google OAuth callback
router.get("/google/callback",passport.authenticate("google", { 
    session: false,
    failureRedirect: "/" }), async (req, res) => {
    try {
        const { id, displayName, emails , photos} = req.user;
        const email = emails[0].value;
        const user = await userModel.findOne({ email });
         await sendNotification({ 
            userId: id,
            action: "google_login",
            timestamp: new Date().toISOString(),
            emails: email
          }); // Send notification to the user
        if (!user) {
            const newUser = new userModel({
                username: displayName,
                email,
                googleId: id,
                avatar: photos[0].value, // Set the avatar URL from Google profile
            });
            await newUser.save();
        }

        const token = jwt.sign({ id:user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "1h" });
       res.cookie("token", token, { httpOnly: true, secure: true, sameSite: "None" });
        res.redirect("http://localhost:5173");
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Internal server error" });
    }
});

export default router;