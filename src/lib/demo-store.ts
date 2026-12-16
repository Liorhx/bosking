import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Order, Product, ProductBatch, TrackingStatus } from "@/types";

interface LocalStoreData {
  products: Product[];
  orders: Order[];
  batches: ProductBatch[];
}

const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod-bosking-sniper",
    slug: "bosking-sniper",
    name: "Bosking Sniper",
    subtitle: "Pour Homme · Smoked Cedar & Gunpowder Spice",
    category: "Oud & Woody",
    concentration: "Eau de Parfum (25% Oil)",
    description:
      "Precision-crafted for bold presence. Opening with crisp black cardamom and bergamot before locking onto smoked cedarwood, vetiver, and dark leather-amber.",
    top_notes: ["Black Cardamom", "Calabrian Bergamot", "Pink Pepper"],
    heart_notes: ["Smoked Cedar", "Clary Sage", "Lavender"],
    base_notes: ["Dark Vetiver", "Leather Amber", "Oud Wood"],
    longevity: "10–12 Hours",
    occasion: "Signature, Evening & Nightlife",
    image_url: "/perfumes/bosking-sniper.jpg",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-sn-100",
        product_id: "prod-bosking-sniper",
        size_ml: "100ml",
        sku: "BK-SN-100",
        price_inr: 2999,
        compare_at_inr: 3698,
        stock: 65,
      },
      {
        id: "var-sn-50",
        product_id: "prod-bosking-sniper",
        size_ml: "50ml",
        sku: "BK-SN-50",
        price_inr: 1899,
        compare_at_inr: 2399,
        stock: 80,
      },
    ],
  },
  {
    id: "prod-royal-oud",
    slug: "bosking-royal-oud",
    name: "Bosking Royal Oud",
    subtitle: "Smoked Agarwood & Saffron Reserve",
    category: "Oud & Woody",
    concentration: "Extrait de Parfum (30% Oil)",
    description:
      "A commanding signature blending warm Kashmiri saffron with aged Assam agarwood and velvety amber resin. Crafted for unforgettable evenings.",
    top_notes: ["Kashmiri Saffron", "Black Pepper", "Bergamot"],
    heart_notes: ["Aged Agarwood", "Damask Rose", "Incense"],
    base_notes: ["Ambergris", "Sandalwood", "Dark Musk"],
    longevity: "10–12 Hours",
    occasion: "Evening, Weddings & Signature",
    image_url: "/perfumes/royal-oud.svg",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-ro-50",
        product_id: "prod-royal-oud",
        size_ml: "50ml",
        sku: "BK-RO-50",
        price_inr: 2299,
        compare_at_inr: 2799,
        stock: 45,
      },
      {
        id: "var-ro-100",
        product_id: "prod-royal-oud",
        size_ml: "100ml",
        sku: "BK-RO-100",
        price_inr: 3499,
        compare_at_inr: 4199,
        stock: 32,
      },
    ],
  },
  {
    id: "prod-noir-bergamot",
    slug: "bosking-noir-bergamot",
    name: "Bosking Noir Bergamot",
    subtitle: "Crisp Calabrian Citrus & Cedar",
    category: "Fresh & Citrus",
    concentration: "Eau de Parfum (22% Oil)",
    description:
      "Sparkling sun-ripened bergamot balanced against crushed juniper berries, smoked vetiver, and clean white cedar. Effortless daytime luxury.",
    top_notes: ["Calabrian Bergamot", "Grapefruit Zest", "Pink Pepper"],
    heart_notes: ["Juniper Berry", "Clary Sage", "Cardamom"],
    base_notes: ["Haitian Vetiver", "White Cedar", "Ambroxan"],
    longevity: "8–10 Hours",
    occasion: "Office, Daywear & All-Season",
    image_url: "/perfumes/noir-bergamot.svg",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-nb-50",
        product_id: "prod-noir-bergamot",
        size_ml: "50ml",
        sku: "BK-NB-50",
        price_inr: 1799,
        compare_at_inr: 2199,
        stock: 60,
      },
      {
        id: "var-nb-100",
        product_id: "prod-noir-bergamot",
        size_ml: "100ml",
        sku: "BK-NB-100",
        price_inr: 2799,
        compare_at_inr: 3399,
        stock: 40,
      },
    ],
  },
  {
    id: "prod-velvet-rose",
    slug: "bosking-velvet-rose",
    name: "Bosking Velvet Rose",
    subtitle: "Crimson Rose & Spiced Praline",
    category: "Floral & Amber",
    concentration: "Eau de Parfum (25% Oil)",
    description:
      "An opulent modern floral anchored by velvety Turkish rose petals, warm nutmeg, and dark Madagascar vanilla.",
    top_notes: ["Lychee", "Mandarin", "Nutmeg"],
    heart_notes: ["Turkish Rose", "Peony", "Roasted Praline"],
    base_notes: ["Madagascar Vanilla", "Cashmere Wood", "Patchouli"],
    longevity: "9–11 Hours",
    occasion: "Date Night & Celebrations",
    image_url: "/perfumes/velvet-rose.svg",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-vr-50",
        product_id: "prod-velvet-rose",
        size_ml: "50ml",
        sku: "BK-VR-50",
        price_inr: 1999,
        compare_at_inr: 2499,
        stock: 50,
      },
      {
        id: "var-vr-100",
        product_id: "prod-velvet-rose",
        size_ml: "100ml",
        sku: "BK-VR-100",
        price_inr: 2999,
        compare_at_inr: 3699,
        stock: 28,
      },
    ],
  },
  {
    id: "prod-saffron-mist",
    slug: "bosking-saffron-mist",
    name: "Bosking Saffron Mist",
    subtitle: "Golden Amber & White Suede",
    category: "Floral & Amber",
    concentration: "Extrait de Parfum (28% Oil)",
    description:
      "Luminous spun saffron draped over creamy white suede, jasmine sambac, and warm tonka bean. Intimate yet magnetic.",
    top_notes: ["Saffron Thread", "Bitter Almond", "Pear"],
    heart_notes: ["Jasmine Sambac", "White Suede", "Orris"],
    base_notes: ["Tonka Bean", "Golden Amber", "Cedarwood"],
    longevity: "10–12 Hours",
    occasion: "Signature & Gifting",
    image_url: "/perfumes/saffron-mist.svg",
    is_featured: false,
    is_active: true,
    variants: [
      {
        id: "var-sm-50",
        product_id: "prod-saffron-mist",
        size_ml: "50ml",
        sku: "BK-SM-50",
        price_inr: 2199,
        compare_at_inr: 2699,
        stock: 38,
      },
      {
        id: "var-sm-100",
        product_id: "prod-saffron-mist",
        size_ml: "100ml",
        sku: "BK-SM-100",
        price_inr: 3299,
        compare_at_inr: 3999,
        stock: 24,
      },
    ],
  },
  {
    id: "prod-discovery-set",
    slug: "bosking-discovery-set",
    name: "Bosking Discovery Vault",
    subtitle: "4 × 5ml Travel Vial Collection",
    category: "Discovery Set",
    concentration: "4 Signature Fragrances",
    description:
      "Experience all four signature Bosking creations before choosing your full bottle. Includes a ₹499 redeemable voucher on your next 100ml order.",
    top_notes: ["Royal Oud (5ml)", "Noir Bergamot (5ml)"],
    heart_notes: ["Velvet Rose (5ml)", "Saffron Mist (5ml)"],
    base_notes: ["Includes ₹499 Bottle Voucher"],
    longevity: "60+ Sprays Total",
    occasion: "First-Time Buyers & Gifting",
    image_url: "/perfumes/discovery-set.svg",
    is_featured: true,
    is_active: true,
    variants: [
      {
        id: "var-ds-20",
        product_id: "prod-discovery-set",
        size_ml: "4 × 5ml",
        sku: "BK-DS-20",
        price_inr: 699,
        compare_at_inr: 999,
        stock: 120,
      },
    ],
  },
];

const INITIAL_ORDERS: Order[] = [
  {
    id: "ord-sample-1001",
    order_number: "BOSK-1001",
    user_id: "demo-user-1",
    customer_email: "demo@bosking.in",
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
    subtotal_inr: 3499,
    shipping_inr: 0,
    total_inr: 3499,
    tracking_status: "shipped",
    courier_name: "Delhivery Surface",
    tracking_number: "DLV984512008",
    tracking_url: "https://www.delhivery.com/track/package/DLV984512008",
    estimated_delivery: "2–3 Business Days",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
    items: [
      {
        product_id: "prod-royal-oud",
        variant_id: "var-ro-100",
        product_name: "Bosking Royal Oud",
        size_ml: "100ml",
        quantity: 1,
        unit_price_inr: 3499,
      },
    ],
    events: [
      {
        id: "evt-1",
        status: "placed",
        title: "Order Placed",
        description: "Order BOSK-1001 received and queued for preparation.",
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
        title: "Hand-Packed",
        description: "Bottle sealed in shockproof foam casing (Batch BK-2026-RO01).",
        location: "Mumbai Atelier",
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
    id: "batch-0",
    batch_code: "BK-2026-SN01",
    product_name: "Bosking Sniper (Pour Homme)",
    size_ml: "100ml",
    manufactured_date: "2026-12-01",
    expiry_date: "2029-11-30",
    origin: "Mumbai, India",
    is_authentic: true,
  },
  {
    id: "batch-1",
    batch_code: "BK-2026-RO01",
    product_name: "Bosking Royal Oud",
    size_ml: "100ml",
    manufactured_date: "2026-10-15",
    expiry_date: "2029-10-14",
    origin: "Mumbai, India",
    is_authentic: true,
  },
  {
    id: "batch-2",
    batch_code: "BK-2026-NB02",
    product_name: "Bosking Noir Bergamot",
    size_ml: "50ml",
    manufactured_date: "2026-11-01",
    expiry_date: "2029-10-31",
    origin: "Mumbai, India",
    is_authentic: true,
  },
  {
    id: "batch-3",
    batch_code: "BK-2026-VR03",
    product_name: "Bosking Velvet Rose",
    size_ml: "100ml",
    manufactured_date: "2026-11-20",
    expiry_date: "2029-11-19",
    origin: "Mumbai, India",
    is_authentic: true,
  },
];

const STORE_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), "bosking-local-db.json")
  : path.join(process.cwd(), ".bosking-local-db.json");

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
    };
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
        location: params.eventLocation || "Bosking Fulfillment",
        created_at: new Date().toISOString(),
      },
    ],
  };

  store.orders[idx] = updated;
  writeLocalStore(store);
  return updated;
}

export function addLocalProduct(product: Product): Product {
  const store = readLocalStore();
  store.products.unshift(product);
  writeLocalStore(store);
  return product;
}

export function verifyLocalBatch(batchCode: string): ProductBatch | null {
  const normalized = batchCode.trim().toUpperCase();
  return (
    readLocalStore().batches.find(
      (b) => b.batch_code.toUpperCase() === normalized
    ) ?? null
  );
}
