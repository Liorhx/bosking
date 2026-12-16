import type { TrackingStatus } from "@/types";

export const FREE_SHIPPING_THRESHOLD_INR = 1499;
export const STANDARD_SHIPPING_FEE_INR = 99;

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const TRACKING_STEPS: {
  key: TrackingStatus;
  label: string;
  description: string;
}[] = [
  {
    key: "placed",
    label: "Order Placed",
    description: "Your Bosking order has been received.",
  },
  {
    key: "confirmed",
    label: "Confirmed",
    description: "Payment & fragrance selection verified.",
  },
  {
    key: "packed",
    label: "Packed",
    description: "Hand-packed in shockproof luxury casing.",
  },
  {
    key: "shipped",
    label: "Shipped",
    description: "Dispatched with our fragrance-safe surface courier.",
  },
  {
    key: "out_for_delivery",
    label: "Out for Delivery",
    description: "Courier is on the way to your address.",
  },
  {
    key: "delivered",
    label: "Delivered",
    description: "Delivered safely. Enjoy your Bosking scent.",
  },
];

export function getTrackingStepIndex(status: TrackingStatus): number {
  if (status === "cancelled") return -1;
  return TRACKING_STEPS.findIndex((s) => s.key === status);
}
