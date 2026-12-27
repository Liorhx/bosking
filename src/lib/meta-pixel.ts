export function trackMetaEvent(
  eventName: string,
  params?: Record<string, unknown>,
  eventId?: string
): void {
  if (typeof window === "undefined" || typeof window.fbq !== "function") {
    return;
  }
  if (eventId) {
    window.fbq("track", eventName, params || {}, { eventID: eventId });
  } else {
    window.fbq("track", eventName, params || {});
  }
}

export function trackMetaAddToCart(params: {
  contentId: string;
  name: string;
  valueInr: number;
  quantity: number;
}): void {
  trackMetaEvent("AddToCart", {
    content_ids: [params.contentId],
    content_name: params.name,
    content_type: "product",
    value: params.valueInr * params.quantity,
    currency: "INR",
    num_items: params.quantity,
  });
}

export function trackMetaInitiateCheckout(params: {
  valueInr: number;
  numItems: number;
  contentIds: string[];
}): void {
  trackMetaEvent("InitiateCheckout", {
    value: params.valueInr,
    currency: "INR",
    content_type: "product",
    content_ids: params.contentIds,
    num_items: params.numItems,
  });
}

export function trackMetaPurchase(
  params: {
    orderNumber: string;
    valueInr: number;
    items?: Array<{
      productId?: string;
      product_id?: string;
      slug?: string;
      quantity?: number;
    }>;
  },
  attempt = 0
): void {
  if (typeof window === "undefined" || !params.orderNumber) return;

  const storageKey = `boskin_pixel_purchase_${params.orderNumber}`;
  try {
    if (window.sessionStorage.getItem(storageKey) === "1") {
      return;
    }
  } catch {
    // ignore storage restriction
  }

  if (typeof window.fbq !== "function") {
    if (attempt < 10) {
      window.setTimeout(() => trackMetaPurchase(params, attempt + 1), 300);
    }
    return;
  }

  const contentIds = (params.items || [])
    .map((item) => item.slug || item.productId || item.product_id || "")
    .filter(Boolean);
  const numItems = (params.items || []).reduce(
    (sum, item) => sum + (item.quantity || 1),
    0
  );

  window.fbq(
    "track",
    "Purchase",
    {
      value: params.valueInr,
      currency: "INR",
      content_type: "product",
      ...(contentIds.length > 0 ? { content_ids: contentIds } : {}),
      ...(numItems > 0 ? { num_items: numItems } : {}),
    },
    { eventID: params.orderNumber }
  );

  try {
    window.sessionStorage.setItem(storageKey, "1");
  } catch {
    // ignore storage restriction
  }
}
