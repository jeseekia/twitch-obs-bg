const params = new URLSearchParams(location.search);
const key = params.get("key") || "";

const bg = document.getElementById("bg");
const fade = document.getElementById("fade");
const promptEl = document.getElementById("prompt");
const metaEl = document.getElementById("meta");
const statusEl = document.getElementById("status");

const socket = io({
  auth: { key }
});

function swapImage(dataUrl, prompt, meta) {
  fade.style.opacity = "1";
  setTimeout(() => {
    bg.src = dataUrl || "";
    promptEl.textContent = prompt || "";
    metaEl.textContent = meta || "";
    fade.style.opacity = "0";
  }, 160);
}

socket.on("connect", () => {
  metaEl.textContent = "Connected";
  statusEl.textContent = "Connected";
});

socket.on("connect_error", (err) => {
  metaEl.textContent = "Not authorized (check ?key=...)";
  statusEl.textContent = "Socket auth failed";
  console.error(err);
});

socket.on("background", (payload) => {
  const when = payload.updatedAt ? new Date(payload.updatedAt).toLocaleTimeString() : "";
  const meta = `${payload.source || "?"} @ ${when}`;
  swapImage(payload.imageDataUrl, payload.prompt, meta);
});

socket.on("status", (payload) => {
  const when = payload?.updatedAt ? new Date(payload.updatedAt).toLocaleTimeString() : "";
  const state = payload?.state || "?";
  const message = payload?.message || "";
  statusEl.textContent = `${state} @ ${when} — ${message}`;
});
