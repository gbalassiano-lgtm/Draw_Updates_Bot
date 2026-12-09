import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { calendarAlerts } from "../lib/draw-calendar.js";
import {
  filterUnseenAlerts,
  loadCalendarOverlay,
  markAlertsSeen,
} from "../lib/draw-state.js";
import { formatDayBeforeMessage } from "../lib/message-format.js";
import { sendTelegramMessage } from "../lib/telegram.js";

export default defineTool({
  description: prompt`
    Check for tomorrow's draws, format a flagged Portuguese Telegram alert,
    and send it when there is something new. Idempotent via seen keys.
  `,
  effect: "idempotent",
  inputSchema: z.object({
    send: z.boolean().default(true),
  }),
  async execute({ send }, ctx) {
    const overlay = await loadCalendarOverlay(ctx.host.kv);
    const candidates = calendarAlerts(new Date(), overlay);
    const newAlerts = await filterUnseenAlerts(ctx.host.kv, candidates);

    if (newAlerts.length === 0) {
      return {
        checkedAt: new Date().toISOString(),
        newAlertCount: 0,
        sent: false,
        preview: null,
      };
    }

    const text = formatDayBeforeMessage(newAlerts);

    if (ctx.session.purpose === "eval" || !send) {
      return {
        checkedAt: new Date().toISOString(),
        newAlertCount: newAlerts.length,
        sent: false,
        preview: text,
        newAlerts,
      };
    }

    const result = await sendTelegramMessage(text, { parseMode: "HTML" });
    if (result.ok) {
      await markAlertsSeen(ctx.host.kv, newAlerts);
    }

    return {
      checkedAt: new Date().toISOString(),
      newAlertCount: newAlerts.length,
      sent: result.ok,
      messageId: result.messageId,
      error: result.error,
      preview: text,
      newAlerts,
    };
  },
});
