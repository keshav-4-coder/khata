import { formatRs } from "./money.ts";

export type Language = "en" | "ne";

export function reminderText(lang: Language, shop: string, customer: string, balance: number) {
  const amount = formatRs(balance);
  return lang === "ne"
    ? `नमस्ते ${customer} जी, ${shop} मा तपाईंको ${amount} उधारो बाँकी छ। अनुकूल समयमा भुक्तानी गरिदिनुहोला। धन्यवाद।`
    : `Namaste ${customer}, your balance at ${shop} is ${amount}. Please pay when it is convenient. Thank you.`;
}

export const whatsappUrl = (phone: string, text: string) =>
  `https://wa.me/977${phone}?text=${encodeURIComponent(text)}`;

export const smsUrl = (phone: string, text: string) =>
  `sms:+977${phone}?body=${encodeURIComponent(text)}`;
