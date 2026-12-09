import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { calendarAlerts } from "../lib/draw-calendar.js";
import {
  filterUnseenAlerts,
  loadCalendarOverlay,
  markAlertsSeen,
} from "../lib/draw-state.js";

export default defineTool({
  description: prompt`
    Check the curated draw calendar for draws happening **tomorrow**
    (America/Sao_Paulo). Returns only day-before alerts not yet sent
    (deduped in host kv) and marks them seen.
  `,
  effect: "idempotent",
  inputSchema: z.object({}),
  async execute(_input, ctx) {
    const overlay = await loadCalendarOverlay(ctx.host.kv);
    const candidates = calendarAlerts(new Date(), overlay);
    const newAlerts = await filterUnseenAlerts(ctx.host.kv, candidates);
    await markAlertsSeen(ctx.host.kv, newAlerts);

    return {
      checkedAt: new Date().toISOString(),
      mode: "day_before",
      timezone: "America/Sao_Paulo",
      candidateCount: candidates.length,
      newAlertCount: newAlerts.length,
      newAlerts,
    };
  },
});
