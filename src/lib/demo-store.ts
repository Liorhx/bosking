import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  Coupon,
  Order,
  Product,
  ProductBatch,
  ProductReview,
  TrackingStatus,
} from "@/types";

interface LocalStoreData {
  products: Product[];
  orders: Order[];
  batches: ProductBatch[];
  coupons?: Coupon[];
  reviews?: ProductReview[];
}

const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod-boskin-sniper",
    slug: "boskin-sniper",
    name: "Boskin Sniper",
    subtitle: "Smoked Oud & Spice",
    category: "Smoked Oud & Spice",
    concentration: "Extrait de Parfum (32% Oil)",
    description:
      "Bold black cardamom and bergamot layered over smoked cedarwood, vetiver, and warm amber.",
    top_notes: ["Black Cardamom", "Calabrian Bergamot", "Pink Pepper"],
    heart_notes: ["Smoked Cedar", "Clary Sage", "Lavender"],
    base_notes: ["Dark Vetiver", "Leather Amber", "Oud Wood"],
    longevity: "48–72 Hours",
    occasion: "Signature, Evening & Nightlife",
    image_url: "/perfumes/boskin-sniper.webp",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-sn-100",
        product_id: "prod-boskin-sniper",
        size_ml: "50ml",
        sku: "BSK-SN-100",
        price_inr: 799,
        compare_at_inr: 1999,
        stock: 65,
        image_url: "/perfumes/boskin-sniper.webp",
      },
      {
        id: "var-sn-30",
        product_id: "prod-boskin-sniper",
        size_ml: "30ml",
        sku: "BSK-SN-30",
        price_inr: 599,
        compare_at_inr: 1499,
        stock: 60,
        image_url: "/perfumes/boskin-sniper-30ml.webp",
      },
    ],
  },
  {
    id: "prod-boskin-phantom",
    slug: "boskin-phantom",
    name: "Boskin Phantom",
    subtitle: "Fresh Bergamot & Iris",
    category: "Nocturnal Fresh",
    concentration: "Extrait de Parfum (30% Oil)",
    description:
      "Cool, mysterious, and magnetic. Chilled juniper and crisp bergamot melt into powdery silver iris, salted driftwood, and clean white musk.",
    top_notes: ["Iced Bergamot", "Juniper Berry", "Mint Leaf"],
    heart_notes: ["Silver Iris", "Violet Leaf", "Blue Lavender"],
    base_notes: ["White Smoke", "Driftwood", "Ambroxan"],
    longevity: "48–72 Hours",
    occasion: "Office, All-Day & Date Night",
    image_url: "/perfumes/boskin-phantom.webp",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-ph-100",
        product_id: "prod-boskin-phantom",
        size_ml: "50ml",
        sku: "BSK-PH-100",
        price_inr: 799,
        compare_at_inr: 1999,
        stock: 52,
        image_url: "/perfumes/boskin-phantom.webp",
      },
      {
        id: "var-ph-30",
        product_id: "prod-boskin-phantom",
        size_ml: "30ml",
        sku: "BSK-PH-30",
        price_inr: 599,
        compare_at_inr: 1499,
        stock: 50,
        image_url: "/perfumes/boskin-phantom-30ml.webp",
      },
    ],
  },
  {
    id: "prod-boskin-venom",
    slug: "boskin-venom",
    name: "Boskin Venom",
    subtitle: "Saffron & Dark Leather",
    category: "Dark Spice & Leather",
    concentration: "Extrait de Parfum (36% Oil)",
    description:
      "Intoxicating and unapologetic. Fiery Kashmiri saffron and green cardamom strike through dark orchid, smoked patchouli, and resinous leather.",
    top_notes: ["Green Cardamom", "Saffron Thread", "Black Plum"],
    heart_notes: ["Black Orchid", "Nutmeg", "Cypriol"],
    base_notes: ["Smoked Leather", "Dark Patchouli", "Tonka Bean"],
    longevity: "48–72 Hours",
    occasion: "Night Out, Parties & Statement",
    image_url: "/perfumes/boskin-venom.webp",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-vn-100",
        product_id: "prod-boskin-venom",
        size_ml: "50ml",
        sku: "BSK-VN-100",
        price_inr: 799,
        compare_at_inr: 1999,
        stock: 44,
        image_url: "/perfumes/boskin-venom.webp",
      },
      {
        id: "var-vn-30",
        product_id: "prod-boskin-venom",
        size_ml: "30ml",
        sku: "BSK-VN-30",
        price_inr: 599,
        compare_at_inr: 1499,
        stock: 45,
        image_url: "/perfumes/boskin-venom-30ml.webp",
      },
    ],
  },
  {
    id: "prod-boskin-royal",
    slug: "boskin-royal",
    name: "Boskin Royal",
    subtitle: "Damask Rose & Oud",
    category: "Royal Rose & Oud",
    concentration: "Extrait de Parfum (40% Oil)",
    description:
      "Rich Damask rose blended with aged agarwood, warm amber, and smooth sandalwood.",
    top_notes: ["Kashmiri Saffron", "Pink Pepper", "Mandarin"],
    heart_notes: ["Damask Rose", "Aged Agarwood", "Frankincense"],
    base_notes: ["Molten Amber", "Mysore Sandalwood", "Royal Musk"],
    longevity: "48–72 Hours",
    occasion: "Weddings, Festive & Signature",
    image_url: "/perfumes/boskin-royal.webp",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-ry-100",
        product_id: "prod-boskin-royal",
        size_ml: "50ml",
        sku: "BSK-RY-100",
        price_inr: 799,
        compare_at_inr: 1999,
        stock: 36,
        image_url: "/perfumes/boskin-royal.webp",
      },
      {
        id: "var-ry-30",
        product_id: "prod-boskin-royal",
        size_ml: "30ml",
        sku: "BSK-RY-30",
        price_inr: 599,
        compare_at_inr: 1499,
        stock: 40,
        image_url: "/perfumes/boskin-royal-30ml.webp",
      },
    ],
  },
  {
    id: "prod-boskin-trio",
    slug: "boskin-trio-collection",
    name: "Boskin Collection Bundle",
    subtitle: "3-Bottle & All-4 Sets · 30ml & 50ml",
    category: "Collection Bundle",
    concentration: "Full Signature Sets",
    description:
      "Pick any 3 of 4 perfumes or grab all 4 signature scents in 30ml or 50ml at exclusive launch pricing.",
    top_notes: ["Any 3 of 4 Scents", "Or All 4 Bottles"],
    heart_notes: ["30ml & 50ml Options", "30%–40% Pure Oil"],
    base_notes: ["Tracked Pan-India Dispatch", "Luxury Gift Box"],
    longevity: "48–72 Hours Each",
    occasion: "Everyday & Gifting",
    image_url: "/editorial/ingredients-flatlay.jpg",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-trio-3x50",
        product_id: "prod-boskin-trio",
        size_ml: "3 × 50ml",
        sku: "BSK-TRIO-150",
        price_inr: 1899,
        compare_at_inr: 5997,
        stock: 100,
      },
      {
        id: "var-quad-4x50",
        product_id: "prod-boskin-trio",
        size_ml: "4 × 50ml",
        sku: "BSK-QUAD-200",
        price_inr: 2099,
        compare_at_inr: 7996,
        stock: 100,
      },
      {
        id: "var-trio-3x30",
        product_id: "prod-boskin-trio",
        size_ml: "3 × 30ml",
        sku: "BSK-TRIO-90",
        price_inr: 1499,
        compare_at_inr: 4497,
        stock: 100,
      },
      {
        id: "var-quad-4x30",
        product_id: "prod-boskin-trio",
        size_ml: "4 × 30ml",
        sku: "BSK-QUAD-120",
        price_inr: 1799,
        compare_at_inr: 5996,
        stock: 100,
      },
    ],
  },
];

const INITIAL_ORDERS: Order[] = [
  {
    id: "ord-sample-1001",
    order_number: "BSKN-1001",
    user_id: "demo-user-1",
    customer_email: "demo@boskin.in",
    customer_name: "Aarav Mehta",
    customer_phone: "+91 9876543210",
    shipping_address: {
      line1: "402, Heritage Residency, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400050",
      country: "India",
    },
    payment_method: "razorpay",
    payment_status: "paid",
    subtotal_inr: 1899,
    shipping_inr: 0,
    total_inr: 1899,
    tracking_status: "shipped",
    courier_name: "Delhivery Surface",
    tracking_number: "DLV984512008",
    tracking_url: "https://www.delhivery.com/track/package/DLV984512008",
    estimated_delivery: "2–3 Business Days",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
    items: [
      {
        product_id: "prod-boskin-trio",
        variant_id: "var-trio-3x100",
        product_name: "Boskin Trio Collection",
        size_ml: "3 × 50ml (Sniper, Venom, Royal)",
        quantity: 1,
        unit_price_inr: 1899,
      },
    ],
    events: [
      {
        id: "evt-1",
        status: "placed",
        title: "Order Placed",
        description: "Order BSKN-1001 received and queued for preparation.",
        location: "Online Store",
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
      },
      {
        id: "evt-2",
        status: "confirmed",
        title: "Order Confirmed",
        description: "Payment verified via Razorpay.",
        location: "Mumbai Fulfillment",
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 32).toISOString(),
      },
      {
        id: "evt-3",
        status: "packed",
        title: "Packed",
        description: "Order packed and ready for courier pickup.",
        location: "Mumbai Warehouse",
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
      },
      {
        id: "evt-4",
        status: "shipped",
        title: "Dispatched via Delhivery Surface",
        description: "Picked up by courier partner (AWB: DLV984512008).",
        location: "Mumbai Hub",
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(),
      },
    ],
  },
];

const INITIAL_BATCHES: ProductBatch[] = [
  {
    id: "batch-1",
    batch_code: "BSK-2026-SN01",
    product_name: "Boskin Sniper (Pour Homme)",
    size_ml: "50ml",
    manufactured_date: "2026-12-01",
    expiry_date: "2029-11-30",
    origin: "Mumbai, India",
    is_authentic: true,
  },
  {
    id: "batch-2",
    batch_code: "BSK-2026-PH02",
    product_name: "Boskin Phantom",
    size_ml: "50ml",
    manufactured_date: "2026-12-05",
    expiry_date: "2029-12-04",
    origin: "Mumbai, India",
    is_authentic: true,
  },
  {
    id: "batch-3",
    batch_code: "BSK-2026-VN03",
    product_name: "Boskin Venom",
    size_ml: "50ml",
    manufactured_date: "2026-12-08",
    expiry_date: "2029-12-07",
    origin: "Mumbai, India",
    is_authentic: true,
  },
  {
    id: "batch-4",
    batch_code: "BSK-2026-RY04",
    product_name: "Boskin Royal",
    size_ml: "50ml",
    manufactured_date: "2026-12-10",
    expiry_date: "2029-12-09",
    origin: "Mumbai, India",
    is_authentic: true,
  },
];

const STORE_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), "boskin-local-db.json")
  : path.join(process.cwd(), ".boskin-local-db.json");

let memoryStore: LocalStoreData | null = null;

function readLocalStore(): LocalStoreData {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as LocalStoreData;
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // Fallback to in-memory store if disk read fails
  }

  if (!memoryStore) {
    memoryStore = {
      products: structuredClone(INITIAL_PRODUCTS),
      orders: structuredClone(INITIAL_ORDERS),
      batches: structuredClone(INITIAL_BATCHES),
      coupons: [],
    };
  }
  if (!memoryStore.coupons) {
    memoryStore.coupons = [];
  }
  return memoryStore;
}

function writeLocalStore(data: LocalStoreData): void {
  memoryStore = data;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // Ignore read-only filesystem errors in serverless environments
  }
}

export function getLocalProducts(): Product[] {
  return readLocalStore().products.filter((p) => p.is_active);
}

export function getAllLocalProducts(): Product[] {
  return readLocalStore().products;
}

export function getLocalProductBySlug(slug: string): Product | null {
  return readLocalStore().products.find((p) => p.slug === slug) ?? null;
}

export function getLocalOrders(email?: string): Order[] {
  const orders = readLocalStore().orders;
  if (!email) return orders;
  return orders.filter(
    (o) => o.customer_email.toLowerCase() === email.toLowerCase()
  );
}

export function getLocalOrderByLookup(
  orderNumber: string,
  email?: string
): Order | null {
  const normalizedOrder = orderNumber.trim().toUpperCase();
  const order = readLocalStore().orders.find(
    (o) => o.order_number.toUpperCase() === normalizedOrder
  );
  if (!order) return null;
  if (
    email &&
    order.customer_email.toLowerCase() !== email.trim().toLowerCase()
  ) {
    return null;
  }
  return order;
}

export function getLocalOrdersByContact(contact: string): Order[] {
  const trimmed = contact.trim().toLowerCase();
  const digits = trimmed.replace(/\D/g, "");
  return readLocalStore().orders.filter((o) => {
    if (trimmed.includes("@")) {
      return o.customer_email.toLowerCase() === trimmed;
    }
    if (digits.length >= 10) {
      return o.customer_phone.replace(/\D/g, "").slice(-10) === digits.slice(-10);
    }
    return false;
  });
}

export function createLocalOrder(order: Order): Order {
  const store = readLocalStore();
  store.orders.unshift(order);
  writeLocalStore(store);
  return order;
}

export function updateLocalOrderTracking(params: {
  orderId: string;
  tracking_status: TrackingStatus;
  courier_name?: string;
  tracking_number?: string;
  tracking_url?: string;
  estimated_delivery?: string;
  eventTitle: string;
  eventDescription: string;
  eventLocation?: string;
}): Order | null {
  const store = readLocalStore();
  const idx = store.orders.findIndex((o) => o.id === params.orderId);
  if (idx === -1) return null;

  const existing = store.orders[idx];
  const updated: Order = {
    ...existing,
    tracking_status: params.tracking_status,
    courier_name: params.courier_name ?? existing.courier_name,
    tracking_number: params.tracking_number ?? existing.tracking_number,
    tracking_url: params.tracking_url ?? existing.tracking_url,
    estimated_delivery: params.estimated_delivery ?? existing.estimated_delivery,
    updated_at: new Date().toISOString(),
    events: [
      ...(existing.events ?? []),
      {
        id: `evt-${Date.now()}`,
        status: params.tracking_status,
        title: params.eventTitle,
        description: params.eventDescription,
        location: params.eventLocation || "Boskin Fulfillment",
        created_at: new Date().toISOString(),
      },
    ],
  };

  store.orders[idx] = updated;
  writeLocalStore(store);
  return updated;
}

export function deleteLocalOrder(orderId: string): boolean {
  const store = readLocalStore();
  const next = store.orders.filter((o) => o.id !== orderId);
  if (next.length === store.orders.length) return false;
  store.orders = next;
  writeLocalStore(store);
  return true;
}

export function addLocalProduct(product: Product): Product {
  const store = readLocalStore();
  store.products.unshift(product);
  writeLocalStore(store);
  return product;
}

export function updateLocalProduct(params: {
  id: string;
  name?: string;
  subtitle?: string;
  category?: string;
  concentration?: string;
  longevity?: string;
  image_url?: string;
  is_active?: boolean;
  variants?: Array<{
    id: string;
    price_inr?: number;
    compare_at_inr?: number | null;
    stock?: number;
  }>;
}): Product | null {
  const store = readLocalStore();
  const idx = store.products.findIndex((p) => p.id === params.id);
  if (idx === -1) return null;
  const existing = store.products[idx];
  const updatedVariants = existing.variants.map((v) => {
    const patch = params.variants?.find((pv) => pv.id === v.id);
    if (!patch) return v;
    return {
      ...v,
      price_inr: patch.price_inr ?? v.price_inr,
      compare_at_inr:
        patch.compare_at_inr !== undefined
          ? patch.compare_at_inr
          : v.compare_at_inr,
      stock: patch.stock ?? v.stock,
    };
  });

  const updated: Product = {
    ...existing,
    name: params.name ?? existing.name,
    subtitle: params.subtitle ?? existing.subtitle,
    category: params.category ?? existing.category,
    concentration: params.concentration ?? existing.concentration,
    longevity: params.longevity ?? existing.longevity,
    image_url: params.image_url ?? existing.image_url,
    is_active: params.is_active ?? existing.is_active,
    variants: updatedVariants,
  };
  store.products[idx] = updated;
  writeLocalStore(store);
  return updated;
}

export function deleteLocalProduct(id: string): boolean {
  const store = readLocalStore();
  const next = store.products.filter((p) => p.id !== id);
  if (next.length === store.products.length) return false;
  store.products = next;
  writeLocalStore(store);
  return true;
}

export function verifyLocalBatch(batchCode: string): ProductBatch | null {
  const normalized = batchCode.trim().toUpperCase();
  return (
    readLocalStore().batches.find(
      (b) => b.batch_code.toUpperCase() === normalized
    ) ?? null
  );
}

export function getLocalCoupons(): Coupon[] {
  return readLocalStore().coupons ?? [];
}

export function getLocalCouponByCode(code: string): Coupon | null {
  const normalized = code.trim().toUpperCase();
  return (
    (readLocalStore().coupons ?? []).find(
      (c) => c.code.toUpperCase() === normalized
    ) ?? null
  );
}

export function createLocalCoupon(coupon: Coupon): Coupon {
  const store = readLocalStore();
  store.coupons = [
    coupon,
    ...(store.coupons ?? []).filter(
      (c) => c.code.toUpperCase() !== coupon.code.toUpperCase()
    ),
  ];
  writeLocalStore(store);
  return coupon;
}

export function toggleLocalCoupon(id: string, isActive: boolean): Coupon | null {
  const store = readLocalStore();
  const list = store.coupons ?? [];
  const idx = list.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], is_active: isActive };
  store.coupons = list;
  writeLocalStore(store);
  return list[idx];
}

export function updateLocalCoupon(
  id: string,
  patch: Partial<Coupon>
): Coupon | null {
  const store = readLocalStore();
  const list = store.coupons ?? [];
  const idx = list.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  store.coupons = list;
  writeLocalStore(store);
  return list[idx];
}

export function deleteLocalCoupon(id: string): boolean {
  const store = readLocalStore();
  const list = store.coupons ?? [];
  const next = list.filter((c) => c.id !== id);
  if (next.length === list.length) return false;
  store.coupons = next;
  writeLocalStore(store);
  return true;
}

export function incrementLocalCouponUsage(code: string): void {
  const store = readLocalStore();
  const normalized = code.trim().toUpperCase();
  store.coupons = (store.coupons ?? []).map((c) =>
    c.code.toUpperCase() === normalized
      ? { ...c, used_count: (c.used_count || 0) + 1 }
      : c
  );
  writeLocalStore(store);
}

export function getLocalReviews(productSlug?: string): ProductReview[] {
  const list = readLocalStore().reviews ?? [];
  const sorted = [...list].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  if (productSlug && productSlug !== "all") {
    return sorted.filter((r) => r.product_slug === productSlug);
  }
  return sorted;
}

export function addLocalReview(review: ProductReview): ProductReview {
  const store = readLocalStore();
  store.reviews = [review, ...(store.reviews ?? [])];
  writeLocalStore(store);
  return review;
}

export function deleteLocalReview(id: string): boolean {
  const store = readLocalStore();
  const list = store.reviews ?? [];
  const next = list.filter((r) => r.id !== id);
  if (next.length === list.length) return false;
  store.reviews = next;
  writeLocalStore(store);
  return true;
}
