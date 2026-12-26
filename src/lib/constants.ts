import type { TrackingStatus } from "@/types";

export const STANDARD_SHIPPING_FEE_INR = 99;
export const PARTIAL_COD_ADVANCE_INR = 99;

export const SUPPORT_EMAIL = "care@boskin.in";

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function extractIndianDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length >= 12 && digits.startsWith("91")) {
    return digits.slice(2, 12);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1, 11);
  }
  return digits.slice(0, 10);
}

export function normalizeIndianPhone(raw: string): string | null {
  const digits = extractIndianDigits(raw);
  if (digits.length !== 10) return null;
  return `+91 ${digits}`;
}

export function getOrderPaymentSplit(order: {
  payment_method: string;
  payment_status: string;
  total_inr: number;
  advance_paid_inr?: number | null;
  cod_balance_inr?: number | null;
}): {
  isPartialCod: boolean;
  paidOnlineInr: number;
  codBalanceInr: number;
} {
  const isPartialCod = order.payment_method === "partial_cod";
  if (!isPartialCod) {
    return {
      isPartialCod: false,
      paidOnlineInr: order.payment_status === "paid" ? order.total_inr : 0,
      codBalanceInr: 0,
    };
  }
  const advanceTarget = Math.min(PARTIAL_COD_ADVANCE_INR, order.total_inr);
  const paidOnlineInr =
    order.payment_status === "paid"
      ? order.advance_paid_inr && order.advance_paid_inr > 0
        ? order.advance_paid_inr
        : advanceTarget
      : 0;
  const codBalanceInr =
    order.cod_balance_inr != null && order.cod_balance_inr >= 0
      ? order.cod_balance_inr
      : Math.max(0, order.total_inr - advanceTarget);
  return {
    isPartialCod: true,
    paidOnlineInr,
    codBalanceInr,
  };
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
