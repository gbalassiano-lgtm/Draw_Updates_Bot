import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Lists upcoming draws via the calendar tool.",
  async test(t) {
    await t.send("What football competition draws are coming up? Use your tools.");
    t.succeeded();
    t.calledTool("list_upcoming_draws");
    t.notCalledTool("send_telegram_alert");
    t.check(t.reply, includes(/draw|Champions|UEFA|Cup/i));
  },
});
