import express from "express";
import routes from "./routes.js";
import authRoutes from "./authRoutes.js";
import { connectRabbit } from "./rabbitmq.js";
import path from "path";
import { fileURLToPath } from "url";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const publicPath = path.join(__dirname, "../../public");

console.log("Serving static from:", publicPath);

app.use(express.static(publicPath));

import { clients } from "./sseUtils.js";

app.get("/", (req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

const sseAuthMiddleware = (req, res, next) => {
  let token = null;

  if (req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ error: "Unauthorized: No token provided" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
    };
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Unauthorized: Token expired" });
    }
    return res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
};

app.get("/notifications/stream", sseAuthMiddleware, (req, res) => {
  const userId = req.user.id;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  if (!clients.has(userId)) {
    clients.set(userId, []);
  }

  clients.get(userId).push(res);//PUSH THE NOTIFICATION TO THE CLIENT

  console.log(`Client connected for userId: ${userId}. Total clients: ${clients.get(userId).length}`);

  res.write("data: " + JSON.stringify({ type: "connected", message: "Connected to notification stream" }) + "\n\n");

  req.on("close", () => {
    const userClients = clients.get(userId);
    if (userClients) {
      const index = userClients.indexOf(res);
      if (index > -1) {
        userClients.splice(index, 1);
      }
      if (userClients.length === 0) {
        clients.delete(userId);
      }
    }
    console.log(`Client disconnected for userId: ${userId}`);
  });
});


app.use(authRoutes);
app.use(routes);

await connectRabbit();

app.listen(3000, () => {
  console.log("API running on port 3000");
});

export default app;
