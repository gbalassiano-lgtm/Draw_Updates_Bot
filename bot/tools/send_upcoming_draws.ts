import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listCalendarDraws } from "../lib/draw-calendar.js";
import { loadCalendarOverlay } from "../lib/draw-state.js";
import { formatUpcomingMessage } from "../lib/message-format.js";
import { sendTelegramMessage } from "../lib/telegram.js";

export default defineTool({
  description: prompt`
    Format and optionally send the next football competition draws to Telegram
    (flags + dates). Use when someone asks for próximos sorteios.
  `,
  effect: "write",
  inputSchema: z.object({
    limit: z.number().int().min(1).max(20).default(8),
    send: z.boolean().default(true),
    chatId: z.string().min(1).optional(),
  }),
  dryRunResult: ({ limit, send, chatId }) => ({
    ok: true,
    dryRun: true,
    limit,
    send,
    chatId: chatId ?? null,
  }),
  async execute({ limit, send, chatId }, ctx) {
    const overlay = await loadCalendarOverlay(ctx.host.kv);
    const draws = listCalendarDraws(new Date(), overlay);
    const text = formatUpcomingMessage(draws, { limit });

    if (ctx.session.purpose === "eval" || !send) {
      return {
        ok: true,
        sent: false,
        preview: text,
        count: Math.min(limit, draws.length),
        total: draws.length,
      };
    }

    const result = await sendTelegramMessage(text, {
      parseMode: "HTML",
      chatId,
    });
    return {
      ...result,
      sent: result.ok,
      preview: text,
      count: Math.min(limit, draws.length),
      total: draws.length,
    };
  },
});
