import { defineSchedule } from "@grok/agent-sdk/schedules";
import telegram from "../channels/telegram.js";

type CheckResult = {
  newAlertCount?: number;
  newAlerts?: unknown[];
  footballDataErrors?: string[];
};

/** Every 6 hours UTC: poll for new draws; wake Telegram channel only when needed. */
export default defineSchedule({
  cron: "0 */6 * * *",
  async run({ callTool, receive, waitUntil, appAuth }) {
    const outcome = await callTool("check_new_draws", { lookAheadDays: 21 });
    if (outcome.isError) {
      return;
    }

    const result = outcome.result as CheckResult;
    const count = result.newAlertCount ?? 0;
    if (count <= 0) {
      return;
    }

    const errors =
      result.footballDataErrors && result.footballDataErrors.length > 0
        ? `\nAPI notes: ${result.footballDataErrors.join("; ")}`
        : "";

    waitUntil(
      receive(telegram, {
        message: [
          "New football draw alerts were detected.",
          "Format a concise Telegram message from this JSON, then call send_telegram_alert with that text.",
          "Do not invent competitions that are not in the JSON.",
          "",
          "```json",
          JSON.stringify(result.newAlerts ?? [], null, 2),
          "```",
          errors,
        ].join("\n"),
        auth: appAuth,
      }),
    );
  },
});
