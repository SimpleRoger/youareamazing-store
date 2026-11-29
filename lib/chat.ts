// Shared constants/types for the site chat widget and its API routes.

// Fired on window to open the chat widget from anywhere: detail = { view: "track" | "message" }.
export const OPEN_CHAT_EVENT = "yaa:open-chat";
export type ChatEntryView = "track" | "message";

export function openChat(view: ChatEntryView) {
  window.dispatchEvent(new CustomEvent(OPEN_CHAT_EVENT, { detail: { view } }));
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_MESSAGE_LENGTH = 2000;

export function isValidEmail(email: string) {
  return email.length <= MAX_EMAIL_LENGTH && EMAIL_RE.test(email);
}

export interface OrderStatusResult {
  orderName: string;
  placedAt: string;
  status: "processing" | "shipped" | "in_transit" | "out_for_delivery" | "delivered" | "cancelled" | "attention";
  tracking: { company: string | null; number: string | null; url: string | null }[];
}

export const ORDER_STATUS_TEXT: Record<OrderStatusResult["status"], string> = {
  processing: "We've got your order and it's being packed. You'll get an email with tracking as soon as it ships.",
  shipped: "Your order has shipped.",
  in_transit: "Your order is on its way.",
  out_for_delivery: "Your order is out for delivery today.",
  delivered: "Your order has been delivered.",
  cancelled: "This order was cancelled. If that's unexpected, send us a message.",
  attention: "There's an issue with this delivery — send us a message and we'll sort it out.",
};
