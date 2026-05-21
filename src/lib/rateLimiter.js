import redis from "../shared/redis.js";

const RATE_LIMIT = 5;
const WINDOW = 60;

const script = `
  local key = KEYS[1]
  local limit = tonumber(ARGV[1])
  local window = tonumber(ARGV[2])

  local current = redis.call("INCR", key)

  if current == 1 then
    redis.call("EXPIRE", key, window)
  end

  if current > limit then
    return 0
  else
    return 1
  end
`;

export const checkRateLimit = async (userId) => {
  const key = `notif:rate:${userId}`;

  const allowed = await redis.eval(
    script,
    1,
    key,
    RATE_LIMIT,
    WINDOW
  );

  return allowed === 1;
};