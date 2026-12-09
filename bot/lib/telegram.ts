type TelegramSendResult = {
  ok: boolean;
  messageId?: number;
  error?: string;
};

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

export async function sendTelegramMessage(
  text: string,
  options?: {
    parseMode?: "HTML" | "Markdown" | "MarkdownV2";
    chatId?: string;
  },
): Promise<TelegramSendResult> {
  const token = requireEnv("TELEGRAM_BOT_TOKEN");
  const chatId = options?.chatId?.trim() || requireEnv("TELEGRAM_CHAT_ID");

  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: options?.parseMode ?? "HTML",
      disable_web_page_preview: true,
    }),
  });


  const body = (await res.json()) as {
    ok?: boolean;
    result?: { message_id?: number };
    description?: string;
  };

  if (!res.ok || !body.ok) {
    return {
      ok: false,
      error: body.description ?? `HTTP ${res.status}`,
    };
  }

  return {
    ok: true,
    messageId: body.result?.message_id,
  };
}
