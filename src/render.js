import OpenAI from "openai";
import { GoogleGenAI } from "@google/genai";
import crypto from "crypto";

const provider = (process.env.IMAGE_PROVIDER || "local").toLowerCase();

function hashToInt(str) {
  const h = crypto.createHash("sha256").update(str).digest("hex").slice(0, 8);
  return parseInt(h, 16);
}

function seededRand(seed) {
  let x = seed >>> 0;
  return () => (x = (1664525 * x + 1013904223) >>> 0) / 2 ** 32;
}

function escapeXml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function svgDataUrlFromPrompt(prompt) {
  const seed = hashToInt(prompt);
  const rand = seededRand(seed);

  const palettes = [
    ["#0B1026", "#5B2EFF", "#00F5D4"],
    ["#050A12", "#00A3FF", "#FF2BD6"],
    ["#0B1320", "#F97316", "#1E3A8A"],
    ["#06121A", "#22C55E", "#F59E0B"]
  ];
  const pal = palettes[Math.floor(rand() * palettes.length)];

  const w = 1920, h = 1080;
  const cx = Math.floor(rand() * w);
  const cy = Math.floor(rand() * h);

  const circles = Array.from({ length: 18 }).map(() => {
    const r = Math.floor(40 + rand() * 260);
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    const a = (0.05 + rand() * 0.12).toFixed(3);
    const fill = pal[Math.floor(rand() * pal.length)];
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${a}"/>`;
  }).join("\n");

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <radialGradient id="g" cx="${cx}" cy="${cy}" r="1200" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${pal[2]}" stop-opacity="0.35"/>
      <stop offset="0.5" stop-color="${pal[1]}" stop-opacity="0.25"/>
      <stop offset="1" stop-color="${pal[0]}" stop-opacity="1"/>
    </radialGradient>
    <filter id="blur">
      <feGaussianBlur stdDeviation="22"/>
    </filter>
  </defs>

  <rect width="100%" height="100%" fill="${pal[0]}"/>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <g filter="url(#blur)">
    ${circles}
  </g>

  <rect width="100%" height="100%" fill="black" opacity="0.15"/>

  <text x="40" y="1040" fill="white" opacity="0.18"
        font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        font-size="26">${escapeXml(prompt)}</text>
</svg>`.trim();

  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}

async function openaiImage(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === "your_openai_key") throw new Error("OPENAI_API_KEY is missing");

  const client = new OpenAI({ apiKey });

  const model = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
  const size = process.env.OPENAI_IMAGE_SIZE || "1536x1024";
  const quality = process.env.OPENAI_IMAGE_QUALITY || "medium";

  const result = await client.images.generate({
    model,
    prompt,
    size,
    quality
  });

  const b64 = result?.data?.[0]?.b64_json;
  if (!b64) throw new Error("No image returned from OpenAI");
  return "data:image/png;base64," + b64;
}

let _geminiClient;
function geminiClient() {
  if (_geminiClient) return _geminiClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key") throw new Error("GEMINI_API_KEY is missing");
  _geminiClient = new GoogleGenAI({ apiKey });
  return _geminiClient;
}

async function geminiImage(prompt) {
  const model = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
  const aspectRatio = process.env.GEMINI_ASPECT_RATIO || "16:9";
  const imageSize = process.env.GEMINI_IMAGE_SIZE; // optional, e.g. 2K/4K for gemini-3-pro-image-preview

  const config = {
    responseModalities: ["Image"],
    imageConfig: {
      aspectRatio,
      ...(imageSize ? { imageSize } : {})
    }
  };

  const response = await geminiClient().models.generateContent({
    model,
    contents: prompt,
    config
  });

  const parts = response?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p?.inlineData?.data);
  const b64 = imgPart?.inlineData?.data;
  if (!b64) throw new Error("No image returned from Gemini");
  const mime = imgPart?.inlineData?.mimeType || "image/png";
  return `data:${mime};base64,${b64}`;
}

export async function generateBackgroundImage(prompt) {
  if (provider === "openai") return await openaiImage(prompt);
  if (provider === "gemini" || provider === "nanobanana" || provider === "nano-banana") {
    return await geminiImage(prompt);
  }
  return svgDataUrlFromPrompt(prompt);
}
