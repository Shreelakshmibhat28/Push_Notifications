import express from "express";
import redis from "../shared/redis.js";
import { getChannel } from "./rabbitmq.js";
import { sendEvent } from "./sseUtils.js";
import Notification from "../shared/db.js";
import { rateLimitMiddleware } from "../middleware/middleware.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/notifications", authMiddleware, rateLimitMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { message, scheduleAt } = req.body;

    if (!message) {
      return res.status(400).json({ error: "message is required" });
    }

    if (scheduleAt) {
      const notification = await Notification.create({
        userId,
        message,
        scheduleAt,
        status: "scheduled",
      });
      
      sendEvent(userId, {
        type: "scheduled",
        message,
        scheduleAt,
        status: "scheduled",
        userId,
        timestamp: new Date().toISOString()
      });
      
      return res.json({ message: "Scheduled" });
    }

    const channel = getChannel();
    channel.sendToQueue(
      "notification_queue",
      Buffer.from(JSON.stringify({ userId, message })),
      { persistent: true }
    );

    sendEvent(userId, {
      type: "queued",
      message,
      userId,
      timestamp: new Date().toISOString()
    });

    res.json({ message: "Queued" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.post("/save-subscription", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { subscription } = req.body;

    if (!subscription) {
      return res.status(400).json({ error: "subscription is required" });
    }

    await Notification.updateOne(
      { userId },
      { $set: { subscription } },
      { upsert: true }
    );

    res.json({ message: "Subscription saved" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.get("/vapidPublicKey", (req, res) => {
  res.json({ publicKey: process.env.PUBLIC_KEY });
});

export default router;