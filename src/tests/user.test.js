import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import mongoose from "mongoose";
import User from "../shared/User.js";
import { connectTestDB, disconnectTestDB, clearCollections } from "./setup.js";

describe("User Model", () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  beforeEach(async () => {
    await clearCollections();
  });

  it("should create a user with valid data", async () => {
    const user = await User.create({
      username: "testuser",
      email: "test@example.com",
      password: "secret123",
    });

    expect(user._id).toBeDefined();
    expect(user.username).toBe("testuser");
    expect(user.email).toBe("test@example.com");
    expect(user.role).toBe("user");
    expect(user.createdAt).toBeDefined();
  });

  it("should hash the password before saving (never store plaintext)", async () => {
    const plainPassword = "secret123";
    const user = await User.create({
      username: "hashtest",
      email: "hash@example.com",
      password: plainPassword,
    });

    const found = await User.findById(user._id).select("+password");
    expect(found.password).not.toBe(plainPassword);
    expect(found.password).toMatch(/^\$2[ab]\$/);
  });

  it("should return true from comparePassword for correct password", async () => {
    const user = await User.create({
      username: "comparetest",
      email: "compare@example.com",
      password: "mypassword",
    });
    const found = await User.findById(user._id).select("+password");
    const result = await found.comparePassword("mypassword");
    expect(result).toBe(true);
  });

  it("should return false from comparePassword for wrong password", async () => {
    const user = await User.create({
      username: "wrongpass",
      email: "wrong@example.com",
      password: "correctpass",
    });
    const found = await User.findById(user._id).select("+password");
    const result = await found.comparePassword("wrongpass");
    expect(result).toBe(false);
  });

  it("should strip password from toJSON output", async () => {
    const user = await User.create({
      username: "jsontest",
      email: "json@example.com",
      password: "secret123",
    });
    const json = user.toJSON();
    expect(json.password).toBeUndefined();
    expect(json.username).toBe("jsontest");
  });

  it("should accept 'admin' as a valid role", async () => {
    const admin = await User.create({
      username: "adminuser",
      email: "admin@example.com",
      password: "admin123",
      role: "admin",
    });
    expect(admin.role).toBe("admin");
  });


  it("should fail to create user without username", async () => {
    await expect(
      User.create({ email: "noname@example.com", password: "secret123" })
    ).rejects.toThrow(/Username is required/);
  });

  it("should fail to create user without email", async () => {
    await expect(
      User.create({ username: "noemail", password: "secret123" })
    ).rejects.toThrow(/Email is required/);
  });

  it("should fail to create user without password", async () => {
    await expect(
      User.create({ username: "nopass", email: "nopass@example.com" })
    ).rejects.toThrow(/Password is required/);
  });

  it("should fail with invalid email format", async () => {
    await expect(
      User.create({ username: "bademail", email: "not-an-email", password: "secret123" })
    ).rejects.toThrow(/Invalid email format/);
  });

  it("should fail with password shorter than 6 characters", async () => {
    await expect(
      User.create({ username: "shortpass", email: "short@example.com", password: "abc" })
    ).rejects.toThrow(/at least 6 characters/);
  });

  it("should fail with username shorter than 3 characters", async () => {
    await expect(
      User.create({ username: "ab", email: "ab@example.com", password: "secret123" })
    ).rejects.toThrow(/at least 3 characters/);
  });

  it("should fail with duplicate email", async () => {
    await User.create({ username: "user1", email: "dup@example.com", password: "secret123" });
    await expect(
      User.create({ username: "user2", email: "dup@example.com", password: "secret123" })
    ).rejects.toThrow();
  });

  it("should fail with duplicate username", async () => {
    await User.create({ username: "dupuser", email: "one@example.com", password: "secret123" });
    await expect(
      User.create({ username: "dupuser", email: "two@example.com", password: "secret123" })
    ).rejects.toThrow();
  });

  it("should reject invalid role value", async () => {
    await expect(
      User.create({
        username: "badrole",
        email: "badrole@example.com",
        password: "secret123",
        role: "superadmin",
      })
    ).rejects.toThrow();
  });
});
