import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { sendTelegramMessage } from "../lib/telegram.js";

export default defineTool({
  description: prompt`
    Send a formatted football draw alert to the configured Telegram chat.
    Requires TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID.
  `,
  effect: "write",
  inputSchema: z.object({
    text: z.string().min(1).max(4000),
  }),
  dryRunResult: ({ text }) => ({
    ok: true,
    dryRun: true,
    previewChars: text.length,
  }),
  async execute({ text }, ctx) {
    if (ctx.session.purpose === "eval") {
      return { ok: true, skipped: "eval", previewChars: text.length };
    }

    const result = await sendTelegramMessage(text);
    return result;
  },
});
