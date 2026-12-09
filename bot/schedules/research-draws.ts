import { defineSchedule } from "@grok/agent-sdk/schedules";
import telegram from "../channels/telegram.js";

/**
 * Monday and Thursday 15:00 UTC (~12:00 BRT): scrape federation pages and
 * refresh the draw calendar overlay.
 */
export default defineSchedule({
  cron: "0 15 * * 1,4",
  async run({ receive, waitUntil, appAuth }) {
    waitUntil(
      receive(telegram, {
        message: [
          "Scheduled football draw calendar research (Mon/Thu).",
          "1. Call list_upcoming_draws for the current calendar.",
          "2. Call research_draw_sources (all sources).",
          "3. Compare official pages to the calendar. Only keep competition draws",
          "   (group / knockout / cup draw ceremonies), never match results.",
          "4. If dates are new or changed, call apply_calendar_updates with upserts",
          "   (ISO UTC drawAt, stable ids like ucl-2026-27-ko-playoff).",
          "   apply_calendar_updates also publishes the public GitHub JSON feed.",
          "5. Always call publish_upcoming_draws_feed at the end so the shifts",
          "   schedule raw URL stays current (no-ops if unchanged).",
          "6. If you applied updates, send a short Portuguese Telegram summary via",
          "   send_telegram_alert listing what changed. If nothing changed, do not",
          "   call send_telegram_alert — reply with one short sentence.",
          "Do not invent draws. Prefer official federation wording; note uncertainty.",
        ].join("\n"),
        auth: appAuth,
      }),
    );
  },
});
