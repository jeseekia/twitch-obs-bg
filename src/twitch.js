import { ApiClient } from "@twurple/api";
import { StaticAuthProvider } from "@twurple/auth";
import { EventSubWsListener } from "@twurple/eventsub-ws";
import { ChatClient } from "@twurple/chat";

export async function startTwitchListeners({ onRewardRedeemed, onOwnerPrompt }) {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const accessToken = process.env.TWITCH_ACCESS_TOKEN;

  const broadcasterId = process.env.TWITCH_BROADCASTER_ID;
  const channelLogin = process.env.TWITCH_CHANNEL_LOGIN;
  const rewardId = process.env.TWITCH_REWARD_ID;

  if (!clientId || !accessToken) {
    throw new Error("Missing TWITCH_CLIENT_ID or TWITCH_ACCESS_TOKEN");
  }
  if (!broadcasterId || !channelLogin) {
    throw new Error("Missing TWITCH_BROADCASTER_ID or TWITCH_CHANNEL_LOGIN");
  }

  const authProvider = new StaticAuthProvider(clientId, accessToken);
  const apiClient = new ApiClient({ authProvider });

  const listener = new EventSubWsListener({ apiClient });
  await listener.start();

  if (rewardId) {
    listener.onChannelRedemptionAddForReward(broadcasterId, rewardId, async (event) => {
      console.log(`[Reward] redeemed by ${event.userName}: ${event.rewardTitle}`);
      await onRewardRedeemed?.(event);
    });
  } else {
    console.warn("TWITCH_REWARD_ID is not set; reward redemptions will be ignored until you configure it.");
  }

  const chatClient = new ChatClient({
    authProvider,
    channels: [channelLogin]
  });

  chatClient.onMessage(async (_channel, _user, text, msg) => {
    if (!text?.toLowerCase().startsWith("!bg")) return;

    console.log(`[Chat] command received from ${msg?.userInfo?.userName || _user}: ${text}`);

    const isOwner = Boolean(msg?.userInfo?.isBroadcaster) || msg?.userInfo?.userId === broadcasterId;
    if (!isOwner) {
      console.log("[Chat] ignored command (sender is not broadcaster)");
      return;
    }

    const arg = text.replace(/^!bg\s*/i, "").trim();
    console.log(`[Chat] accepted owner command, arg: ${arg || "<empty>"}`);
    await onOwnerPrompt?.(arg, msg);
  });

  await chatClient.connect();

  console.log("Twitch listeners online.");
  console.log(`Chat connected to #${channelLogin}`);
  console.log('Chat command: "!bg <prompt>" or "!bg random" (broadcaster only).');
}
