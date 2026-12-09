import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { buildUpcomingDrawsFeed } from "../lib/upcoming-draws-feed.js";
import { loadCalendarOverlay } from "../lib/draw-state.js";

export default defineTool({
  description: prompt`
    Return the public upcoming-draws JSON feed (same shape as
    GET /v1/channels/upcoming-draws). Use for external apps or hosting
    tool calls when the channel GET body is unavailable.
  `,
  effect: "read",
  inputSchema: z.object({
    limit: z.number().int().min(1).max(50).optional().default(20),
  }),
  async execute({ limit }, ctx) {
    const overlay = await loadCalendarOverlay(ctx.host.kv);
    return buildUpcomingDrawsFeed(overlay, { limit });
  },
});
