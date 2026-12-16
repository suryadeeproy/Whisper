import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { rateLimit } from "express-rate-limit";
import { customAlphabet } from "nanoid";

import { db } from "./db.js";
import {
  isMeaningfulText,
  containsProfanity,
  scoreSentiment,
  sanitizePlainText,
} from "./moderation.js";

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const app = express();

// ================= CORE MIDDLEWARE =================
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: (origin, cb) => {
      // Allow same-origin / server-to-server / curl (no origin header),
      // the configured client URL, and any localhost origin for local dev.
      if (
        !origin ||
        origin === CLIENT_URL ||
        /^http:\/\/localhost:\d+$/.test(origin) ||
        /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)
      ) {
        return cb(null, true);
      }
      cb(null, true); // permissive by default for hackathon/demo deployments
    },
  })
);
app.use(express.json({ limit: "10kb" }));
app.use(morgan("dev"));

// ================= HELPERS =================
const roomCodeGen = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 6);
const adminKeyGen = customAlphabet(
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
  24
);
const idGen = customAlphabet(
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
  12
);

const CATEGORIES = ["general", "positive", "negative", "suggestion"];

function publicRoom(room) {
  return {
    code: room.code,
    title: room.title,
    description: room.description,
    createdAt: room.createdAt,
    isActive: room.isActive,
  };
}

function publicFeedback(fb) {
  return {
    id: fb.id,
    roomCode: fb.roomCode,
    message: fb.message,
    category: fb.category,
    sentiment: fb.sentiment || scoreSentiment(fb.message),
    upvotes: fb.upvotes,
    createdAt: fb.createdAt,
  };
}

function getRoomOr404(req, res) {
  const code = req.params.code?.toUpperCase();
  const room = db.raw.rooms[code];
  if (!room) {
    res.status(404).json({ error: "Room not found. Check the code and try again." });
    return null;
  }
  return room;
}

function requireAdmin(req, res, room) {
  const key = req.header("x-admin-key");
  if (!key || key !== room.adminKey) {
    res.status(403).json({ error: "Invalid admin key." });
    return false;
  }
  return true;
}

// ================= RATE LIMITS =================
const submitLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "You're submitting feedback too fast. Please slow down." },
});

const createRoomLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many rooms created from this network. Try again later." },
});

// ================= HEALTH =================
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "anonymous-feedback-server" });
});
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// ================= ROOMS =================
app.post("/api/rooms", createRoomLimiter, (req, res) => {
  const title = sanitizePlainText((req.body?.title || "").toString()).slice(0, 80);
  const description = sanitizePlainText((req.body?.description || "").toString()).slice(0, 200);

  if (!title || title.length < 2) {
    return res.status(400).json({ error: "Please give your room a title (2+ characters)." });
  }

  let code = roomCodeGen();
  while (db.raw.rooms[code]) code = roomCodeGen();

  const adminKey = adminKeyGen();
  const room = {
    code,
    title,
    description,
    adminKey,
    createdAt: new Date().toISOString(),
    isActive: true,
  };

  db.raw.rooms[code] = room;
  db.save();

  res.status(201).json({ ...publicRoom(room), adminKey });
});

app.get("/api/rooms/:code", (req, res) => {
  const room = getRoomOr404(req, res);
  if (!room) return;

  const feedbackCount = Object.values(db.raw.feedbacks).filter(
    (f) => f.roomCode === room.code
  ).length;

  res.json({ ...publicRoom(room), feedbackCount });
});

app.delete("/api/rooms/:code", (req, res) => {
  const room = getRoomOr404(req, res);
  if (!room) return;
  if (!requireAdmin(req, res, room)) return;

  room.isActive = false;
  db.save();
  res.json({ success: true });
});

// ================= FEEDBACK =================
app.get("/api/rooms/:code/feedbacks", (req, res) => {
  const room = getRoomOr404(req, res);
  if (!room) return;

  const sort = req.query.sort === "top" ? "top" : "new";
  let list = Object.values(db.raw.feedbacks).filter((f) => f.roomCode === room.code);

  list = sort === "top"
    ? list.sort((a, b) => b.upvotes - a.upvotes || new Date(b.createdAt) - new Date(a.createdAt))
    : list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json(list.map(publicFeedback));
});

app.post("/api/rooms/:code/feedbacks", submitLimiter, (req, res) => {
  const room = getRoomOr404(req, res);
  if (!room) return;

  if (!room.isActive) {
    return res.status(403).json({ error: "This room is closed and no longer accepting feedback." });
  }

  const rawMessage = (req.body?.message || "").toString();
  const message = sanitizePlainText(rawMessage).slice(0, 500);
  let category = (req.body?.category || "general").toString().toLowerCase();
  if (!CATEGORIES.includes(category)) category = "general";

  if (!message) {
    return res.status(400).json({ error: "Feedback message is required." });
  }
  if (message.length < 3) {
    return res.status(400).json({ error: "Feedback is too short. Add a bit more detail." });
  }
  if (!isMeaningfulText(message)) {
    return res.status(400).json({ error: "That doesn't look like readable feedback. Please rewrite it." });
  }
  if (containsProfanity(message)) {
    return res.status(400).json({ error: "Please keep feedback respectful and free of profanity." });
  }

  const feedback = {
    id: idGen(),
    roomCode: room.code,
    message,
    category,
    sentiment: scoreSentiment(message),
    upvotes: 0,
    createdAt: new Date().toISOString(),
  };

  db.raw.feedbacks[feedback.id] = feedback;
  db.save();

  res.status(201).json(publicFeedback(feedback));
});

app.post("/api/rooms/:code/feedbacks/:id/upvote", (req, res) => {
  const room = getRoomOr404(req, res);
  if (!room) return;

  const fb = db.raw.feedbacks[req.params.id];
  if (!fb || fb.roomCode !== room.code) {
    return res.status(404).json({ error: "Feedback not found." });
  }

  fb.upvotes += 1;
  db.save();
  res.json(publicFeedback(fb));
});

app.delete("/api/rooms/:code/feedbacks/:id", (req, res) => {
  const room = getRoomOr404(req, res);
  if (!room) return;
  if (!requireAdmin(req, res, room)) return;

  const fb = db.raw.feedbacks[req.params.id];
  if (!fb || fb.roomCode !== room.code) {
    return res.status(404).json({ error: "Feedback not found." });
  }

  delete db.raw.feedbacks[req.params.id];
  db.save();
  res.json({ success: true });
});

app.get("/api/rooms/:code/stats", (req, res) => {
  const room = getRoomOr404(req, res);
  if (!room) return;

  const list = Object.values(db.raw.feedbacks).filter((f) => f.roomCode === room.code);

  const byCategory = { general: 0, positive: 0, negative: 0, suggestion: 0 };
  const bySentiment = { positive: 0, neutral: 0, negative: 0 };

  for (const f of list) {
    byCategory[f.category] = (byCategory[f.category] || 0) + 1;
    const sentiment = f.sentiment || scoreSentiment(f.message);
    bySentiment[sentiment] = (bySentiment[sentiment] || 0) + 1;
  }

  res.json({
    total: list.length,
    totalUpvotes: list.reduce((sum, f) => sum + f.upvotes, 0),
    byCategory,
    bySentiment,
  });
});

// ================= 404 + ERRORS =================
app.use((req, res) => {
  res.status(404).json({ error: "Not found." });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

app.listen(PORT, () => {
  console.log(`\n  ➜  Anonymous Feedback API running at http://localhost:${PORT}\n`);
});
