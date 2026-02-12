---
name: Bug report
about: Report a reproducible bug in twitch-obs-bg
labels: bug
---

## Summary
A clear and concise description of the bug.

## Expected behavior
What you expected to happen.

## Actual behavior
What happened instead.

## Reproduction steps
1. 
2. 
3. 

## Mode affected
- [ ] `!bg random` chat command
- [ ] `!bg <prompt>` chat command
- [ ] Channel Points reward redemption
- [ ] OBS browser source rendering

## Environment
- OS:
- Node version:
- `IMAGE_PROVIDER` (`local`, `openai`, or `gemini`):
- Project version/commit:

## Logs / errors
Paste relevant terminal output or error messages.

> Do **not** include API keys, OAuth tokens, or `OBS_KEY`.

## Checklist (before submitting)
- [ ] `npm start` runs and `/health` returns `{ "ok": true }`
- [ ] OBS Browser Source URL includes `?key=...` and matches `.env`
- [ ] `.env` contains required values for selected mode/provider
- [ ] Twitch scopes are correct:
  - [ ] `chat:read` for `!bg` chat commands
  - [ ] `channel:read:redemptions` for reward redemptions
- [ ] If reward flow fails, `TWITCH_REWARD_ID` is set to the exact reward id from `npm run lookup`
