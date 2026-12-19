import {
  getLocalOrderByLookup,
  getLocalOrders,
  getLocalOrdersByContact,
  getLocalProductBySlug,
  getLocalProducts,
  verifyLocalBatch,
} from "@/lib/demo-store";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/env";
import { createAdminSupabase, createServerSupabase } from "@/lib/supabase/server";
import type { Order, Product, ProductBatch } from "@/types";

export async function getCatalogProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return getLocalProducts();
  }

  const supabase = await createServerSupabase();
  if (!supabase) return getLocalProducts();

  const { data, error } = await supabase
    .from("products")
    .select("*, variants:product_variants(*)")
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (error || !data || data.length === 0) {
    return getLocalProducts();
  }

  return data as Product[];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) {
    return getLocalProductBySlug(slug);
  }

  const supabase = await createServerSupabase();
  if (!supabase) return getLocalProductBySlug(slug);

  const { data, error } = await supabase
    .from("products")
    .select("*, variants:product_variants(*)")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    return getLocalProductBySlug(slug);
  }

  return data as Product;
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

  const { data, error } = await supabase
    .from("orders")
    .select("*, items:order_items(*), events:order_tracking_events(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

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

export async function verifyProductBatch(
  batchCode: string
): Promise<ProductBatch | null> {
  if (!isSupabaseConfigured()) {
    return verifyLocalBatch(batchCode);
  }

  const supabase = await createServerSupabase();
  if (!supabase) return verifyLocalBatch(batchCode);

  const { data, error } = await supabase
    .from("product_batches")
    .select("*")
    .ilike("batch_code", batchCode.trim())
    .maybeSingle();

  if (error || !data) {
    return verifyLocalBatch(batchCode);
  }

  return data as ProductBatch;
}
