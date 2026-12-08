import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { COMPETITIONS } from "../lib/competitions.js";
import { calendarAlerts, listCalendarDraws } from "../lib/draw-calendar.js";

export default defineTool({
  description: prompt`
    List curated upcoming football competition draws without marking them seen.
    Use for on-demand questions about the calendar.
  `,
  effect: "read",
  inputSchema: z.object({
    lookAheadDays: z.number().int().min(1).max(120).optional(),
  }),
  async execute({ lookAheadDays }) {
    const lookAhead = lookAheadDays ?? 45;
    return {
      competitions: COMPETITIONS.map((c) => ({
        id: c.id,
        name: c.name,
        region: c.region,
      })),
      calendar: listCalendarDraws(),
      withinWindow: calendarAlerts(new Date(), lookAhead),
      lookAheadDays: lookAhead,
    };
  },
});
