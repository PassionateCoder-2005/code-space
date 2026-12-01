import express from "express";
import dotenv from "dotenv";
import morgan from "morgan";
import channel from "./mq.js";
import { sendEmail } from "./email.js";

const app = express();
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.send("Notification service is running");
});

app.get("/_status/healthz", (req, res) => {
  res.status(200).json({ status: "healthy" });
});
app.get("/_status/readyz", (req, res) => {
  res.status(200).json({ status: "ready" });
});
channel.consume("auth_notification_queue", async (msg) => {
  if (msg !== null) {
    const messageContent = msg.content.toString();
    console.log("Received notification:", messageContent);
    try {
        const {userId,action,timestamp,emails} = JSON.parse(messageContent);
        const subject = "Notification";
        const text = `A new login action has been performed by user ${userId} at ${timestamp}. Action: ${action}`;
        const html = `<p>A new login action has been performed by user ${userId} at ${timestamp}.</p><p>Action: ${action}</p>`;
        
        await sendEmail(emails, subject, text, html);
        channel.ack(msg); // Acknowledge the message after processing
    } catch (error) {
        console.error("Error processing notification:", error);
        channel.nack(msg, false, false); // Reject the message without requeueing
    }
    }
});
   
export default app;