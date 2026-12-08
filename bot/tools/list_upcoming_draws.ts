import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { COMPETITIONS } from "../lib/competitions.js";
import { calendarAlerts, listCalendarDraws } from "../lib/draw-calendar.js";

export default defineTool({
  description: prompt`
    List curated upcoming football competition draws without marking them seen.
    Also shows which draws would alert today as day-before reminders.
  `,
  effect: "read",
  inputSchema: z.object({}),
  async execute() {
    return {
      competitions: COMPETITIONS.map((c) => ({
        id: c.id,
        name: c.name,
        region: c.region,
      })),
      calendar: listCalendarDraws(),
      dayBeforeAlertsIfRunNow: calendarAlerts(new Date()),
      alertTimezone: "America/Sao_Paulo",
      alertMode: "day_before",
      notes: [
        "Brasileirão Série A: no draw (points).",
        "Copa do Brasil 2027: participants published; initial draw date still TBC by CBF.",
        "FA Cup 4th-round draw: after 9 Jan weekend; exact draw day TBC.",
      ],
    };
  },
});
