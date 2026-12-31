import type { EmailMessage } from "./types.ts";

/**
 * Builds the sign-in code email. Plain on purpose: no images, links or tracking. The code is
 * digits only, so nothing in the HTML needs escaping.
 *
 * @param to - The recipient.
 * @param code - The one-time code.
 * @param expiresInMinutes - How long the code works.
 * @returns The message.
 */
export function getOtpEmail(
  to: string,
  code: string,
  expiresInMinutes: number,
): EmailMessage {
  const text = `Your Thera sign-in code is ${code}\n\nIt expires in ${expiresInMinutes} minutes. If you didn't ask for it, you can ignore this email.`;
  const html = `<p>Your Thera sign-in code is:</p><p style="font-size:24px;font-weight:600;letter-spacing:4px;font-family:monospace">${code}</p><p>It expires in ${expiresInMinutes} minutes. If you didn't ask for it, you can ignore this email.</p>`;
  return { to, subject: `${code} is your Thera sign-in code`, text, html };
}
