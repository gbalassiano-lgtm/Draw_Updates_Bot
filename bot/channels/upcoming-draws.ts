import {
  defineChannel,
  GET,
  allowAll,
} from "@grok/agent-sdk/channels";
import * as z from "zod/v4";
import { buildUpcomingDrawsFeed } from "../lib/upcoming-draws-feed.js";
import { loadCalendarOverlay } from "../lib/draw-state.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "public, max-age=60",
  "Content-Type": "application/json; charset=utf-8",
};

/**
 * Public JSON feed of upcoming competition draws for external UIs
 * (e.g. shifts-schedule-three.vercel.app).
 *
 * Local serve: GET /v1/channels/upcoming-draws?limit=20
 * On Cursor hosting, custom routes return empty 202 — use
 * public/upcoming-draws.json (GitHub raw) or POST /v1/tools/get_upcoming_draws_feed.
 */
export default defineChannel({
  auth: [allowAll()],
  routes: [
    GET("/", {
      description: "Upcoming football draw ceremonies as JSON",
      querySchema: z.object({
        limit: z.preprocess((value) => {
          if (value === undefined || value === null || value === "") {
            return 20;
          }
          return Number(value);
        }, z.number().int().min(1).max(50)),
      }),
      handler: async (_req, { query, host }) => {
        const overlay = await loadCalendarOverlay(host.kv);
        const feed = buildUpcomingDrawsFeed(overlay, { limit: query.limit });
        return new Response(JSON.stringify(feed), {
          status: 200,
          headers: CORS_HEADERS,
        });
      },
    }),
  ],
});
