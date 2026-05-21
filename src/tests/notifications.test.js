import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import request from "supertest";
import express from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import authRoutes from "../api/authRoutes.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { rateLimitMiddleware } from "../middleware/middleware.js";
import Notification from "../shared/db.js";
import { connectTestDB, disconnectTestDB, clearCollections } from "./setup.js";

const JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key-for-vitest";

vi.mock("../api/rabbitmq.js", () => ({
  getChannel: () => ({
    sendToQueue: vi.fn(),
  }),
  connectRabbit: vi.fn().mockResolvedValue(undefined),
}));


vi.mock("../lib/rateLimiter.js", () => ({
  checkRateLimit: vi.fn().mockResolvedValue(true),
}));

const { default: notificationRoutes } = await import("../api/routes.js");

const app = express();
app.use(express.json());
app.use(authRoutes);
app.use(notificationRoutes);

const makeToken = (payload = {}) =>
  jwt.sign(
    { id: new mongoose.Types.ObjectId().toString(), username: "tester", role: "user", ...payload },
    JWT_SECRET,
    { expiresIn: "1h" }
  );

describe("Notification Routes", () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  beforeEach(async () => {
    await clearCollections();
  });


  it("POST /notifications → 200 queued with valid token, userId and message", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const token = makeToken({ id: userId });
    const res = await request(app)
      .post("/notifications")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: userId, message: "Hello world" });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Queued");
  });

  it("POST /notifications → 401 when Authorization header is missing", async () => {
    const res = await request(app)
      .post("/notifications")
      .send({ userId: "someid", message: "Hello world" });

    expect(res.status).toBe(401);
  });

  it("POST /notifications → 401 when token is invalid", async () => {
    const res = await request(app)
      .post("/notifications")
      .set("Authorization", "Bearer not.a.real.token")
      .send({ userId: "someid", message: "Hello" });

    expect(res.status).toBe(401);
  });

  it("POST /notifications → 400 when message is missing", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const token = makeToken({ id: userId });
    const res = await request(app)
      .post("/notifications")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: userId });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/message is required/i);
  });


  it("POST /notifications → 200 scheduled when scheduleAt is provided", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const token = makeToken({ id: userId });
    const future = new Date(Date.now() + 60_000).toISOString();

    const res = await request(app)
      .post("/notifications")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: userId, message: "Scheduled msg", scheduleAt: future });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Scheduled");
  });

  it("POST /notifications → saves notification to DB when scheduled", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const token = makeToken({ id: userId });
    const future = new Date(Date.now() + 60_000).toISOString();

    await request(app)
      .post("/notifications")
      .set("Authorization", `Bearer ${token}`)
      .send({ userId: userId, message: "DB check", scheduleAt: future });

    const saved = await Notification.findOne({ message: "DB check" });
    expect(saved).not.toBeNull();
    expect(saved.status).toBe("scheduled");
    expect(saved.userId).toBe(userId);
  });


  it("POST /save-subscription → 200 with valid token and subscription", async () => {
    const token = makeToken();
    const res = await request(app)
      .post("/save-subscription")
      .set("Authorization", `Bearer ${token}`)
      .send({
        subscription: {
          endpoint: "https://push.example.com/abc",
          keys: { p256dh: "key1", auth: "auth1" },
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Subscription saved");
  });

  it("POST /save-subscription → 401 when token is missing", async () => {
    const res = await request(app)
      .post("/save-subscription")
      .send({ subscription: { endpoint: "https://push.example.com/abc" } });

    expect(res.status).toBe(401);
  });

  it("POST /save-subscription → 400 when subscription body is missing", async () => {
    const token = makeToken();
    const res = await request(app)
      .post("/save-subscription")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/subscription is required/i);
  });

  it("POST /save-subscription → 401 for expired token", async () => {
    const expiredToken = jwt.sign(
      { id: "user123", username: "tester", role: "user" },
      JWT_SECRET,
      { expiresIn: "-1s" }
    );

    const res = await request(app)
      .post("/save-subscription")
      .set("Authorization", `Bearer ${expiredToken}`)
      .send({ subscription: { endpoint: "https://push.example.com/abc" } });

    expect(res.status).toBe(401);
  });
});
