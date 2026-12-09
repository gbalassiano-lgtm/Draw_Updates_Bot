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
    egressDomains: [
      "api.telegram.org",
      "api.football-data.org",
      "www.uefa.com",
      "uefa.com",
      "www.conmebol.com",
      "conmebol.com",
      "www.cbf.com.br",
      "cbf.com.br",
      "www.concacaf.com",
      "concacaf.com",
      "www.thefa.com",
      "thefa.com",
      "www.rfef.es",
      "rfef.es",
      "www.fff.fr",
      "fff.fr",
      "www.dfb.de",
      "dfb.de",
      "www.figc.it",
      "figc.it",
      "www.cafonline.com",
      "cafonline.com",
    ],
    secretNames: [
      "TELEGRAM_BOT_TOKEN",
      "TELEGRAM_CHAT_ID",
      "FOOTBALL_DATA_API_TOKEN",
    ],
  },
});
