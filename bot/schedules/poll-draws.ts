import { defineSchedule } from "@grok/agent-sdk/schedules";

/**
 * Daily 12:00 UTC (~09:00 BRT): alert only for draws happening tomorrow.
 */
export default defineSchedule({
  cron: "0 12 * * *",
  async run({ callTool }) {
    await callTool("dispatch_day_before_alerts", { send: true });
  },
});
