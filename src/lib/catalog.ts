import { unstable_cache } from "next/cache";
import {
  getLocalOrderByLookup,
  getLocalOrders,
  getLocalOrdersByContact,
  getLocalProductBySlug,
  getLocalProducts,
} from "@/lib/demo-store";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/env";
import {
  createAdminSupabase,
  createPublicSupabase,
  createServerSupabase,
} from "@/lib/supabase/server";
import type { Order, Product } from "@/types";

async function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T | null> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

function normalizeProductVariants(products: Product[]): Product[] {
  return products.map((product) => ({
    ...product,
    variants: [...(product.variants || [])].sort(
      (a, b) => (b.price_inr ?? 0) - (a.price_inr ?? 0)
    ),
  }));
}

const getCachedCatalogProducts = unstable_cache(
  async (): Promise<Product[]> => {
    if (!isSupabaseConfigured()) {
      return getLocalProducts();
    }

    const supabase = createPublicSupabase();
    if (!supabase) return getLocalProducts();

    const result = await withTimeout(
      supabase
        .from("products")
        .select("*, variants:product_variants(*)")
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false }),
      2500
    );

    if (!result || result.error || !result.data || result.data.length === 0) {
      return normalizeProductVariants(getLocalProducts());
    }

    return normalizeProductVariants(result.data as Product[]);
  },
  ["boskin-catalog-products"],
  { revalidate: 300, tags: ["catalog"] }
);

export async function getCatalogProducts(): Promise<Product[]> {
  return getCachedCatalogProducts();
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const catalog = await getCachedCatalogProducts();
  const cachedMatch = catalog.find((p) => p.slug === slug);
  if (cachedMatch) return cachedMatch;

  if (!isSupabaseConfigured()) {
    return getLocalProductBySlug(slug);
  }

  const supabase = createPublicSupabase();
  if (!supabase) return getLocalProductBySlug(slug);

  const result = await withTimeout(
    supabase
      .from("products")
      .select("*, variants:product_variants(*)")
      .eq("slug", slug)
      .single(),
    2500
  );

  if (!result || result.error || !result.data) {
    return getLocalProductBySlug(slug);
  }

  return normalizeProductVariants([result.data as Product])[0];
}

export async function getUserOrders(
  userId?: string,
  email?: string
): Promise<Order[]> {
  if (!isSupabaseConfigured()) {
    return getLocalOrders(email);
  }

  const supabase = await createServerSupabase();
  if (!supabase || !userId) return [];

  let query = supabase
    .from("orders")
    .select("*, items:order_items(*), events:order_tracking_events(*)")
    .order("created_at", { ascending: false });

  if (email?.trim()) {
    query = query.or(
      `user_id.eq.${userId},customer_email.ilike.${email.trim()}`
    );
  } else {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data as Order[];
}

export async function lookupOrderForTracking(
  orderNumber: string,
  email?: string
): Promise<Order | null> {
  if (!isSupabaseAdminConfigured()) {
    return getLocalOrderByLookup(orderNumber, email);
  }

  const admin = createAdminSupabase();
  if (!admin) return getLocalOrderByLookup(orderNumber, email);

  let query = admin
    .from("orders")
    .select("*, items:order_items(*), events:order_tracking_events(*)")
    .ilike("order_number", orderNumber.trim());

  if (email?.trim()) {
    query = query.ilike("customer_email", email.trim());
  }

  const { data, error } = await query.maybeSingle();
  if (error || !data) return null;

  return data as Order;
}

export async function lookupOrdersByContact(
  contact: string
): Promise<Order[]> {
  const trimmed = contact.trim();
  if (!trimmed) return [];

  if (!isSupabaseAdminConfigured()) {
    return getLocalOrdersByContact(trimmed);
  }

  const admin = createAdminSupabase();
  if (!admin) return getLocalOrdersByContact(trimmed);

  const digits = trimmed.replace(/\D/g, "");
  let query = admin
    .from("orders")
    .select("*, items:order_items(*), events:order_tracking_events(*)")
    .order("created_at", { ascending: false })
    .limit(10);

  if (trimmed.includes("@")) {
    query = query.ilike("customer_email", trimmed);
  } else if (digits.length >= 10) {
    query = query.ilike("customer_phone", `%${digits.slice(-10)}`);
  } else {
    return [];
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return data as Order[];
}
