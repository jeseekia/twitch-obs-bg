import "dotenv/config";
import { ApiClient } from "@twurple/api";
import { StaticAuthProvider } from "@twurple/auth";

const clientId = process.env.TWITCH_CLIENT_ID;
const accessToken = process.env.TWITCH_ACCESS_TOKEN;
const channelLogin = process.env.TWITCH_CHANNEL_LOGIN;

if (!clientId || !accessToken || !channelLogin) {
  console.error("Missing TWITCH_CLIENT_ID, TWITCH_ACCESS_TOKEN, or TWITCH_CHANNEL_LOGIN in .env");
  process.exit(1);
}

const authProvider = new StaticAuthProvider(clientId, accessToken);
const apiClient = new ApiClient({ authProvider });

const user = await apiClient.users.getUserByName(channelLogin);
if (!user) {
  console.error("Could not find user by channel login:", channelLogin);
  process.exit(1);
}

console.log("Broadcaster:");
console.log("  login:", channelLogin);
console.log("  id   :", user.id);
console.log("");

try {
  // Twurple v7 expects the second argument as a boolean flag (onlyManageableRewards).
  // Passing an object can serialize to "[object Object]" and cause a 400 from Twitch.
  const rewards = await apiClient.channelPoints.getCustomRewards(user.id, false);
  console.log("Channel Point Rewards (id -> title):");
  for (const r of rewards) {
    console.log(`  ${r.id}  ->  ${r.title}`);
  }
} catch (err) {
  console.log("Could not list rewards. Your token likely needs channel:read:redemptions.");
  console.log(String(err));
}
