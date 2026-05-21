import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import express from "express";
import mongoose from "mongoose";
import authRoutes from "../api/authRoutes.js";
import { connectTestDB, disconnectTestDB, clearCollections } from "./setup.js";

const app = express();
app.use(express.json());
app.use(authRoutes);

describe("Auth Routes — Registration", () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  beforeEach(async () => {
    await clearCollections();
  });

  it("POST /auth/register → 201 with token and user object", async () => {
    const res = await request(app).post("/auth/register").send({
      username: "newuser",
      email: "newuser@example.com",
      password: "secret123",
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe("newuser@example.com");
    expect(res.body.user.password).toBeUndefined();
  });

  it("POST /auth/register → token is a valid JWT string", async () => {
    const res = await request(app).post("/auth/register").send({
      username: "jwtcheck",
      email: "jwtcheck@example.com",
      password: "secret123",
    });

    expect(res.status).toBe(201);
    const parts = res.body.token.split(".");
    expect(parts).toHaveLength(3);
  });

  it("POST /auth/register → 400 when username is missing", async () => {
    const res = await request(app).post("/auth/register").send({
      email: "nousername@example.com",
      password: "secret123",
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it("POST /auth/register → 400 when email is missing", async () => {
    const res = await request(app).post("/auth/register").send({
      username: "noemail",
      password: "secret123",
    });
    expect(res.status).toBe(400);
  });

  it("POST /auth/register → 400 when password is missing", async () => {
    const res = await request(app).post("/auth/register").send({
      username: "nopass",
      email: "nopass@example.com",
    });
    expect(res.status).toBe(400);
  });

  it("POST /auth/register → 400 when body is completely empty", async () => {
    const res = await request(app).post("/auth/register").send({});
    expect(res.status).toBe(400);
  });


  it("POST /auth/register → 400 when password is too short (< 6 chars)", async () => {
    const res = await request(app).post("/auth/register").send({
      username: "shortpass",
      email: "shortpass@example.com",
      password: "abc",
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/6 characters/i);
  });

  it("POST /auth/register → 400 with invalid email format", async () => {
    const res = await request(app).post("/auth/register").send({
      username: "bademail",
      email: "not-an-email",
      password: "secret123",
    });
    expect(res.status).toBe(400);
  });

  it("POST /auth/register → 400 when username is too short (< 3 chars)", async () => {
    const res = await request(app).post("/auth/register").send({
      username: "ab",
      email: "ab@example.com",
      password: "secret123",
    });
    expect(res.status).toBe(400);
  });


  it("POST /auth/register → 409 when email already exists", async () => {
    await request(app).post("/auth/register").send({
      username: "first",
      email: "dup@example.com",
      password: "secret123",
    });

    const res = await request(app).post("/auth/register").send({
      username: "second",
      email: "dup@example.com",
      password: "secret123",
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/Email already registered/i);
  });

  it("POST /auth/register → 409 when username already exists", async () => {
    await request(app).post("/auth/register").send({
      username: "dupuser",
      email: "one@example.com",
      password: "secret123",
    });

    const res = await request(app).post("/auth/register").send({
      username: "dupuser",
      email: "two@example.com",
      password: "secret123",
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/Username already taken/i);
  });
});


describe("Auth Routes — Login", () => {
  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) await connectTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  beforeEach(async () => {
    await clearCollections();
    await request(app).post("/auth/register").send({
      username: "loginuser",
      email: "login@example.com",
      password: "correctpass",
    });
  });


  it("POST /auth/login → 200 with token and user for correct credentials", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "login@example.com",
      password: "correctpass",
    });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe("login@example.com");
    expect(res.body.user.password).toBeUndefined();
  });

  it("POST /auth/login → email matching is case-insensitive", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "LOGIN@EXAMPLE.COM",
      password: "correctpass",
    });
    expect(res.status).toBe(200);
  });


  it("POST /auth/login → 401 for wrong password", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "login@example.com",
      password: "wrongpassword",
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/Invalid email or password/i);
  });

  it("POST /auth/login → 401 for non-existent email", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "nobody@example.com",
      password: "correctpass",
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/Invalid email or password/i);
  });


  it("POST /auth/login → 400 when email is missing", async () => {
    const res = await request(app).post("/auth/login").send({
      password: "correctpass",
    });
    expect(res.status).toBe(400);
  });

  it("POST /auth/login → 400 when password is missing", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "login@example.com",
    });
    expect(res.status).toBe(400);
  });

  it("POST /auth/login → 400 when body is empty", async () => {
    const res = await request(app).post("/auth/login").send({});
    expect(res.status).toBe(400);
  });
});
