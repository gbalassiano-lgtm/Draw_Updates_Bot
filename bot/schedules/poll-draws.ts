import { defineSchedule } from "@grok/agent-sdk/schedules";
import telegram from "../channels/telegram.js";

type CheckResult = {
  newAlertCount?: number;
  newAlerts?: unknown[];
};

/**
 * Daily 12:00 UTC (~09:00 BRT): alert only for draws happening tomorrow.
 */
export default defineSchedule({
  cron: "0 12 * * *",
  async run({ callTool, receive, waitUntil, appAuth }) {
    const outcome = await callTool("check_new_draws", {});
    if (outcome.isError) {
      return;
    }

    const result = outcome.result as CheckResult;
    const count = result.newAlertCount ?? 0;
    if (count <= 0) {
      return;
    }

    waitUntil(
      receive(telegram, {
        message: [
          "Day-before football draw reminder(s).",
          "Format a concise Portuguese Telegram message from this JSON, then call send_telegram_alert.",
          "Lead with 'Amanhã:' and the competition name. Do not invent draws.",
          "",
          "```json",
          JSON.stringify(result.newAlerts ?? [], null, 2),
          "```",
        ].join("\n"),
        auth: appAuth,
      }),
    );
  },
});
