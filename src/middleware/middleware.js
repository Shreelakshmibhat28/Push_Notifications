import { checkRateLimit } from "../lib/rateLimiter.js";

export const rateLimitMiddleware = async (req, res, next) => {
  const userId = req.user?.id || req.body?.userId;

  if (!userId) {
    return res.status(400).json({ error: "userId required" });
  }

  const allowed = await checkRateLimit(userId);

  if (!allowed) {
    return res.status(429).json({ error: "Too Many Requests" });
  }

  next();
};