import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  hosting: {
    egressDomains: ["api.telegram.org", "api.football-data.org"],
    secretNames: [
      "TELEGRAM_BOT_TOKEN",
      "TELEGRAM_CHAT_ID",
      "FOOTBALL_DATA_API_TOKEN",
    ],
  },
});
