import { retailEmailEnabled, type RetailEmailMessage } from "./retailEmail.ts";

export type ResendResult = { kind: "SENT"; id: string } |
  { kind: "RETRY" | "UNKNOWN" | "REVIEW" | "FAILED"; code: string };

export async function sendResendRetailEmail(input: { id: string; from: string; to: string;
  message: RetailEmailMessage }): Promise<ResendResult> {
  if (!retailEmailEnabled()) return { kind: "REVIEW", code: "NOT_CONFIGURED" };
  const secret = process.env.RESEND_API_KEY!.trim();
  if (!/^[0-9a-f-]{36}$/i.test(input.id) || !input.from || !input.to ||
    !input.message.subject || !input.message.text)
    return { kind: "REVIEW", code: "INVALID_MESSAGE" };
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", { method: "POST", redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${secret}`, Accept: "application/json",
        "Content-Type": "application/json", "Idempotency-Key": `retail-email:${input.id}` },
      body: JSON.stringify({ from: input.from, to: [input.to], subject: input.message.subject,
        text: input.message.text }),
    });
  } catch { return { kind: "UNKNOWN", code: "NETWORK_AMBIGUOUS" }; }
  let body: unknown;
  try { body = await response.json(); }
  catch { return { kind: "UNKNOWN", code: "INVALID_RESPONSE" }; }
  const data = body && typeof body === "object" && !Array.isArray(body) ?
    body as Record<string, unknown> : {};
  if (response.ok) {
    if (typeof data.id === "string" && /^[0-9a-f-]{36}$/i.test(data.id))
      return { kind: "SENT", id: data.id };
    return { kind: "UNKNOWN", code: "INVALID_RESPONSE" };
  }
  if (response.status === 409) {
    if (data.name === "concurrent_idempotent_requests")
      return { kind: "RETRY", code: "PROVIDER_CONCURRENT" };
    return { kind: "REVIEW", code: "PROVIDER_CONFLICT" };
  }
  if (response.status === 429 || response.status >= 500)
    return { kind: "UNKNOWN", code: "PROVIDER_AMBIGUOUS" };
  if ([400, 401, 403, 404, 422].includes(response.status))
    return { kind: "FAILED", code: "PROVIDER_REJECTED" };
  return { kind: "UNKNOWN", code: "PROVIDER_AMBIGUOUS" };
}
