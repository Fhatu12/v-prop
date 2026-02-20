import "server-only";

export type EmailPayload = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  tags?: Array<{ name: string; value: string }>;
};

type EmailMode = "log" | "resend";

export async function sendEmail(
  payload: EmailPayload,
): Promise<{ ok: true; mode: EmailMode; id?: string }> {
  const mode: EmailMode =
    process.env.EMAIL_MODE?.trim().toLowerCase() === "resend"
      ? "resend"
      : "log";
  const to = payload.to.trim();
  const subject = payload.subject.trim();
  const text = payload.text.trim();

  if (!to || !subject || !text) {
    throw new Error("Invalid email payload.");
  }

  if (mode !== "resend") {
    console.log("[email]", {
      to,
      subject,
      text,
      html: payload.html,
      tags: payload.tags,
    });
    return { ok: true, mode: "log" };
  }

  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const from = (process.env.EMAIL_FROM || "").trim();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is required for resend mode.");
  }
  if (!from) {
    throw new Error("EMAIL_FROM is required for resend mode.");
  }

  const requestBody: Record<string, unknown> = {
    from,
    to,
    subject,
    text,
  };
  if (payload.html) {
    requestBody.html = payload.html;
  }
  if (payload.tags && payload.tags.length > 0) {
    requestBody.tags = payload.tags;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    throw new Error(`Email provider request failed (${response.status}).`);
  }

  const data = (await response.json().catch(() => null)) as {
    id?: string;
  } | null;
  return { ok: true, mode: "resend", id: data?.id };
}
