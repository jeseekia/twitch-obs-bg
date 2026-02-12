# Twitch → OBS Random Background (Reward + Broadcaster Chat Command)

Generate and display a new livestream background in OBS when:
1) a specific Twitch Channel Points reward is redeemed, or
2) the broadcaster runs `!bg <prompt>` / `!bg random` in chat.

It uses:
- Twitch EventSub over WebSocket to catch reward redemptions
- Twitch chat (IRC via Twurple) to read `!bg` commands
- Socket.IO to push the new background to OBS instantly
- Background generation:
  - `local`: procedural SVG (fast, no external calls)
  - `openai`: AI-generated image via OpenAI Image API
  - `gemini`: AI-generated image via Gemini API (Nano Banana)

---

## 60-second setup (copy/paste)

```bash
npm install
cp .env.example .env
npm start
```

Then open the printed OBS URL:

```text
http://localhost:PORT/obs?key=YOUR_OBS_KEY
```

Minimum values you must fill in `.env` before this is fully functional:
- `TWITCH_CLIENT_ID`
- `TWITCH_ACCESS_TOKEN`
- `TWITCH_CHANNEL_LOGIN`
- `TWITCH_BROADCASTER_ID`
- `OBS_KEY`
- `IMAGE_PROVIDER` and matching provider key (`OPENAI_API_KEY` or `GEMINI_API_KEY`)

To auto-discover broadcaster/reward IDs after token setup:

```bash
npm run lookup
```

### Common first-run errors
- `EADDRINUSE: address already in use`:
  - Another process is already using your port.
  - Change `PORT` in `.env` (for example, `8788`) or stop the existing process.
- OBS says `Not authorized`:
  - The browser source URL `?key=...` value must match `OBS_KEY` in `.env`.
- `!bg` command does nothing:
  - Verify your token has `chat:read` scope.
  - Verify `TWITCH_CHANNEL_LOGIN` and `TWITCH_BROADCASTER_ID` are correct.
  - Only the broadcaster account can run `!bg`.
- Reward redeem does nothing:
  - Set `TWITCH_REWARD_ID` to the exact reward id from `npm run lookup`.
  - Ensure token includes `channel:read:redemptions`.
- OpenAI generation fails:
  - Set a valid `OPENAI_API_KEY`.
  - Confirm your OpenAI project has available billing/quota.
- Gemini generation fails with quota/rate errors:
  - Confirm `GEMINI_API_KEY` is valid for your project.
  - Check Gemini API quota/rate limits for your model.

---

## Requirements
- Node.js 18+ (20+ recommended)
- A Twitch app + broadcaster user access token
- One image provider:
  - OpenAI (`OPENAI_API_KEY`), or
  - Gemini (`GEMINI_API_KEY`), or
  - Local procedural mode (`IMAGE_PROVIDER=local`)

---

## Quick start

### 1) Install
```bash
npm install
```

### 2) Configure env
Copy `.env.example` → `.env` and fill in values:
```bash
cp .env.example .env
```

Required for chat command mode (`!bg`):
- `TWITCH_CLIENT_ID`
- `TWITCH_ACCESS_TOKEN`
- `TWITCH_CHANNEL_LOGIN`
- `TWITCH_BROADCASTER_ID`
- `OBS_KEY` (any random secret string)
- `IMAGE_PROVIDER`

Required by provider:
- if `IMAGE_PROVIDER=openai` → `OPENAI_API_KEY`
- if `IMAGE_PROVIDER=gemini` → `GEMINI_API_KEY`

Optional for reward-redemption mode:
- `TWITCH_REWARD_ID`

### 3) Create Twitch app + token
1. Create an app at https://dev.twitch.tv/console/apps
2. Set redirect URL to `https://localhost`
3. Client type: `Public`
4. Copy Client ID into `TWITCH_CLIENT_ID`

Generate token (replace `YOUR_CLIENT_ID`):
`https://id.twitch.tv/oauth2/authorize?client_id=YOUR_CLIENT_ID&redirect_uri=https://localhost&response_type=token&scope=channel%3Aread%3Aredemptions+chat%3Aread`

After approval, copy `access_token` from:
`https://localhost/#access_token=...`
into `TWITCH_ACCESS_TOKEN`.

### 4) Find broadcaster ID (+ optional reward ID)
After `TWITCH_CLIENT_ID`, `TWITCH_ACCESS_TOKEN`, and `TWITCH_CHANNEL_LOGIN` are set, run:

```bash
npm run lookup
```

It prints:
- your broadcaster user id
- a list of your channel point rewards: `id` + `title`

Copy values into `.env`:
- `TWITCH_BROADCASTER_ID` is required
- `TWITCH_REWARD_ID` is only required if you want reward redemptions to trigger background changes

### 5) Start
```bash
npm start
```

It will print an OBS URL like:
```
http://localhost:PORT/obs?key=YOUR_OBS_KEY
```

---

## OBS Setup
In OBS:
1) Add **Browser Source**
2) URL: `http://localhost:PORT/obs?key=YOUR_OBS_KEY`
3) Size: 1920x1080

Tip: after loading the page, check the status line in the lower-left. It will show `connected`, then `generating / ok / error` during updates.

---

## How to trigger it
- Redeem your configured Channel Points reward → background changes using a random prompt (only if `TWITCH_REWARD_ID` is set)
- In chat (broadcaster only):
  - `!bg neon cyberpunk Detroit skyline, lots of empty space in the center`
  - `!bg random`

The OBS page shows a status line so you can tell whether a request is `generating`, `ok`, or `error`.

---

## Switching image generation modes

### Local procedural SVG (default)
In `.env`:
```
IMAGE_PROVIDER=local
```

### AI image generation (OpenAI)
In `.env`:
```
IMAGE_PROVIDER=openai
OPENAI_API_KEY=...
```

### AI image generation (Gemini / "Nano Banana")
In `.env`:
```
IMAGE_PROVIDER=gemini
GEMINI_API_KEY=...
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image
GEMINI_ASPECT_RATIO=16:9
```

If you want the higher-fidelity (preview) model ("Nano Banana Pro"), switch models:
```
GEMINI_IMAGE_MODEL=gemini-3-pro-image-preview
GEMINI_IMAGE_SIZE=2K
```

---

## Troubleshooting
- If EventSub doesn’t fire: your token should be a broadcaster **user token** with `channel:read:redemptions`.
- If chat doesn’t connect: your token should include `chat:read`, and `TWITCH_CHANNEL_LOGIN` must be correct.
- If OBS shows “Not authorized”: check the `OBS_KEY` in the URL.
- If `!bg` works but reward redeems do nothing: set `TWITCH_REWARD_ID` to the exact reward id you want to watch.
- If images fail with OpenAI: confirm `OPENAI_API_KEY` is valid and has billing/quota.

---

## Security notes
- Never commit `.env`.
- Rotate any token or API key if it is ever shared publicly.
- Keep `OBS_KEY` private; anyone with that value can trigger updates.

---

## Before opening an issue
- Confirm `npm start` runs without crashing and `/health` returns `{"ok":true}`.
- Confirm your OBS Browser Source URL matches your configured port and includes `?key=...`.
- Confirm `.env` has all required values for your selected mode/provider.
- Confirm Twitch token scopes include:
  - `chat:read` for `!bg` commands
  - `channel:read:redemptions` for reward triggers
- If reporting a bug, include:
  - What you expected vs what happened
  - Relevant terminal output/error message
  - Whether this fails for `!bg random`, reward redeem, or both
  - Your `IMAGE_PROVIDER` value (do not include API keys/tokens)

