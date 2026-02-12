import "dotenv/config";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import { Server as SocketIOServer } from "socket.io";

import { randomPrompt, normalizePrompt } from "./prompts.js";
import { generateBackgroundImage } from "./render.js";
import { startTwitchListeners } from "./twitch.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 8787);
const OBS_KEY = process.env.OBS_KEY || "";

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, { cors: { origin: true, credentials: true } });

io.use((socket, next) => {
  const key = socket.handshake.auth?.key;
  if (OBS_KEY && key !== OBS_KEY) return next(new Error("unauthorized"));
  return next();
});

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/obs", (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "obs.html"));
});

let current = {
  prompt: "Waiting for trigger…",
  imageDataUrl: null,
  updatedAt: new Date().toISOString(),
  source: "boot"
};

let status = {
  state: "idle",
  message: "Waiting for trigger…",
  updatedAt: new Date().toISOString()
};

function emitCurrent() {
  io.emit("background", current);
}

function emitStatus() {
  io.emit("status", status);
}

function setStatus(state, message) {
  status = {
    state,
    message,
    updatedAt: new Date().toISOString()
  };
  emitStatus();
}

io.on("connection", (socket) => {
  socket.emit("background", current);
  socket.emit("status", status);
});

app.post("/api/trigger", async (req, res) => {
  const key = req.header("x-obs-key");
  if (OBS_KEY && key !== OBS_KEY) return res.status(401).json({ ok: false, error: "unauthorized" });

  const prompt = normalizePrompt(String(req.body?.prompt || ""));
  await setBackground(prompt || randomPrompt(), "api");
  res.json({ ok: true });
});

let inFlight = false;
async function setBackground(prompt, source) {
  if (inFlight) return;
  inFlight = true;
  try {
    const p = normalizePrompt(prompt);
    setStatus("generating", `Generating image (${source})…`);
    const imageDataUrl = await generateBackgroundImage(p);
    current = {
      prompt: p,
      imageDataUrl,
      updatedAt: new Date().toISOString(),
      source
    };
    emitCurrent();
    setStatus("ok", `Updated from ${source}`);
  } catch (err) {
    console.error("setBackground error:", err);
    setStatus("error", `Generation failed: ${err?.message || "unknown error"}`);
  } finally {
    inFlight = false;
  }
}

server.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT}`);
  console.log(`OBS URL: http://localhost:${PORT}/obs?key=${encodeURIComponent(OBS_KEY)}`);

  startTwitchListeners({
    onRewardRedeemed: async () => {
      await setBackground(randomPrompt(), "reward");
    },
    onOwnerPrompt: async (prompt) => {
      const arg = (prompt || "").trim();
      const p = arg.toLowerCase() === "random" ? randomPrompt() : arg;
      await setBackground(p || randomPrompt(), "chat");
    }
  }).catch((err) => {
    console.warn("Twitch listeners not started:", err?.message || err);
    console.warn(
      "Set TWITCH_CLIENT_ID, TWITCH_ACCESS_TOKEN, TWITCH_CHANNEL_LOGIN, TWITCH_BROADCASTER_ID, and TWITCH_REWARD_ID in .env, then restart the server."
    );
  });
});
