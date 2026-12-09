import {
  defineChannel,
  POST,
  localDevStrict,
} from "@grok/agent-sdk/channels";
import * as z from "zod/v4";

/**
 * Custom Telegram delivery surface.
 * Schedules hand work in via `receive`. Optional HTTP route for local tests.
 * Outbound posts use the `send_telegram_alert` tool (Bot API).
 */
export default defineChannel({
  auth: [localDevStrict()],
  routes: [
    POST("/alert", {
      description: "Start a draw-alert turn (local / loopback)",
      bodySchema: z.object({
        message: z.string().min(1),
      }),
      handler: async (_req, { send, waitUntil, body, auth }) => {
        waitUntil(
          send(body.message, {
            continuationToken: "telegram:draw-alerts",
            title: "Football draw alerts",
            auth,
          }),
        );
        return new Response(null, { status: 202 });
      },
    }),
    POST("/upcoming", {
      description: "Send upcoming draws digest to Telegram (local / loopback)",
      bodySchema: z.object({
        limit: z.number().int().min(1).max(20).optional(),
      }),
      handler: async (_req, { callTool, waitUntil, body }) => {
        waitUntil(
          callTool("send_upcoming_draws", {
            limit: body.limit ?? 8,
            send: true,
          }),
        );
        return new Response(null, { status: 202 });
      },
    }),
  ],
  receive: async (input, { send }) => {
    await send(input.message, {
      continuationToken: "telegram:draw-alerts",
      title: "Football draw alerts",
      auth: input.auth ?? undefined,
    });
  },
});
