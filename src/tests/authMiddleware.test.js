import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { authMiddleware } from "../middleware/authMiddleware.js";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key-for-vitest";

const mockReqResNext = (authHeader) => {
  const req = { headers: { authorization: authHeader } };
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  const next = vi.fn();
  return { req, res, next };
};

describe("Auth Middleware", () => {

  it("should call next() and attach req.user for a valid token", () => {
    const token = jwt.sign(
      { id: "user123", username: "tester", role: "user" },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    const { req, res, next } = mockReqResNext(`Bearer ${token}`);
    authMiddleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.user).toMatchObject({ id: "user123", username: "tester", role: "user" });
    expect(res.status).not.toHaveBeenCalled();
  });


  it("should return 401 when Authorization header is missing", () => {
    const { req, res, next } = mockReqResNext(undefined);
    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining("No token") })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("should return 401 when header does not start with 'Bearer '", () => {
    const { req, res, next } = mockReqResNext("Token abc123");
    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("should return 401 when token part is empty", () => {
    const { req, res, next } = mockReqResNext("Bearer ");
    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });


  it("should return 401 for a tampered / invalid token", () => {
    const { req, res, next } = mockReqResNext("Bearer this.is.not.valid");
    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining("Invalid token") })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("should return 401 for a token signed with a different secret", () => {
    const token = jwt.sign({ id: "abc" }, "wrong-secret", { expiresIn: "1h" });
    const { req, res, next } = mockReqResNext(`Bearer ${token}`);
    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("should return 401 with 'Token expired' message for an expired token", () => {
    const token = jwt.sign(
      { id: "user123", username: "tester", role: "user" },
      JWT_SECRET,
      { expiresIn: "-1s" }
    );

    const { req, res, next } = mockReqResNext(`Bearer ${token}`);
    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining("expired") })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("should return 401 for an empty string token", () => {
    const { req, res, next } = mockReqResNext("");
    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
