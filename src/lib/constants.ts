import type { TrackingStatus } from "@/types";

export const FREE_SHIPPING_THRESHOLD_INR = 1899;
export const STANDARD_SHIPPING_FEE_INR = 99;

export const SUPPORT_PHONE_RAW = "9044914653";
export const SUPPORT_PHONE_DISPLAY = "+91 9044914653";
export const SUPPORT_EMAIL = "care@boskin.in";
export const SUPPORT_WHATSAPP_URL =
  "https://wa.me/919044914653?text=Hi%20Boskin%2C%20I%20would%20like%20to%20know%20more%20about%20your%20perfumes.";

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
    description: "Your Boskin order has been received.",
  },
  {
    key: "confirmed",
    label: "Confirmed",
    description: "Payment & fragrance selection verified.",
  },
  {
    key: "packed",
    label: "Packed",
    description: "Packed safely and ready for dispatch.",
  },
  {
    key: "shipped",
    label: "Shipped",
    description: "Dispatched with our courier partner.",
  },
  {
    key: "out_for_delivery",
    label: "Out for Delivery",
    description: "Courier is on the way to your address.",
  },
  {
    key: "delivered",
    label: "Delivered",
    description: "Delivered safely. Enjoy your Boskin scent.",
  },
];

export function getTrackingStepIndex(status: TrackingStatus): number {
  if (status === "cancelled") return -1;
  return TRACKING_STEPS.findIndex((s) => s.key === status);
}
