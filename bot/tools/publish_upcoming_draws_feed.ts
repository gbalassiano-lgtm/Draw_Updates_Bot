import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { publishUpcomingDrawsFeed } from "../lib/publish-upcoming-draws-feed.js";

export default defineTool({
  description: prompt`
    Write public/upcoming-draws.json (and underscore alias) and push to GitHub
    when the feed changed. Call after apply_calendar_updates, or at the end of
    scheduled research so the shifts schedule raw URL stays current.
  `,
  effect: "write",
  inputSchema: z.object({
    force: z
      .boolean()
      .optional()
      .default(false)
      .describe("Commit/push even if git sees no file changes"),
  }),
  dryRunResult: ({ force }) => ({
    ok: true,
    dryRun: true,
    wouldForce: force,
  }),
  async execute({ force }, ctx) {
    if (ctx.session.purpose === "eval") {
      return { ok: true, skipped: "eval" };
    }
    return publishUpcomingDrawsFeed({ force });
  },
});
