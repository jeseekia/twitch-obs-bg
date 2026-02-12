function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function normalizePrompt(prompt) {
  const p = (prompt || "").trim().slice(0, 280);
  return p.replace(/\s+/g, " ");
}

export function randomPrompt() {
  const vibe = pick([
    "cyberpunk neon",
    "clean minimal",
    "cozy lofi",
    "synthwave retro",
    "futurist glass UI",
    "pixel-art inspired",
    "modern tech studio",
    "dreamy bokeh"
  ]);

  const scene = pick([
    "Detroit skyline at night",
    "abstract circuit traces",
    "floating code particles",
    "city lights through rain",
    "soft gradient clouds",
    "holographic grid horizon",
    "sleek workstation panorama",
    "cosmic aurora over a lake"
  ]);

  const palette = pick([
    "teal and purple",
    "blue and magenta",
    "orange and navy",
    "emerald and gold",
    "lavender and midnight",
    "monochrome with one neon accent"
  ]);

  const composition = pick([
    "lots of negative space in the center for a webcam frame",
    "darker left side, brighter right side",
    "subtle vignette, no harsh contrast",
    "soft depth-of-field, no readable text",
    "no logos, no watermarks"
  ]);

  return normalizePrompt(
    `Livestream background, 16:9, ${vibe}, ${scene}, ${palette}, ${composition}.`
  );
}
