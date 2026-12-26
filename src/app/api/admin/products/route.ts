import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUserSummary } from "@/lib/auth-server";
import {
  addLocalProduct,
  deleteLocalProduct,
  getAllLocalProducts,
  updateLocalProduct,
} from "@/lib/demo-store";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";
import type { Product } from "@/types";

async function requireAdmin() {
  const user = await getCurrentUserSummary();
  return user?.role === "admin";
}

function invalidateCatalogCache() {
  revalidateTag("catalog", "max");
  revalidatePath("/");
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ products: getAllLocalProducts() });
  }

  const admin = createAdminSupabase()!;
  const { data, error } = await admin
    .from("products")
    .select("*, variants:product_variants(*)")
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ products: data || [] });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      name: string;
      subtitle: string;
      category: string;
      concentration: string;
      longevity?: string;
      description: string;
      topNotes: string;
      heartNotes: string;
      baseNotes: string;
      sizeMl: string;
      priceInr: number;
      compareAtInr?: number;
      stock: number;
      imageUrl?: string;
    };

    if (!body.name?.trim() || !body.priceInr || !body.sizeMl?.trim()) {
      return NextResponse.json(
        { error: "Name, bottle size, and price are required." },
        { status: 400 }
      );
    }

    const slug = body.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const splitNotes = (s: string) =>
      s
        .split(",")
        .map((n) => n.trim())
        .filter(Boolean);

    const imageUrl = body.imageUrl?.trim() || "/perfumes/boskin-royal.webp";
    const sku = `BSK-${slug.slice(0, 6).toUpperCase()}-${Date.now()
      .toString()
      .slice(-4)}`;
    const priceInr = Number(body.priceInr);
    const compareAtInr =
      body.compareAtInr && Number(body.compareAtInr) > priceInr
        ? Number(body.compareAtInr)
        : Math.round(priceInr * 2);

    if (!isSupabaseAdminConfigured()) {
      const prodId = `prod-${Date.now()}`;
      const product: Product = {
        id: prodId,
        slug: `${slug}-${Date.now().toString().slice(-3)}`,
        name: body.name.trim(),
        subtitle: body.subtitle?.trim() || "Signature Fragrance",
        category: body.category || "Smoked Oud & Spice",
        concentration: body.concentration || "Extrait de Parfum (35% Oil)",
        description:
          body.description?.trim() || "Small-batch fragrance by Boskin.",
        top_notes: splitNotes(body.topNotes || "Bergamot, Saffron"),
        heart_notes: splitNotes(body.heartNotes || "Rose, Agarwood"),
        base_notes: splitNotes(body.baseNotes || "Amber, Sandalwood"),
        longevity: body.longevity?.trim() || "48–72 Hours",
        occasion: "All Occasions",
        image_url: imageUrl,
        is_featured: true,
        is_active: true,
        variants: [
          {
            id: `var-${Date.now()}`,
            product_id: prodId,
            size_ml: body.sizeMl.trim(),
            sku,
            price_inr: priceInr,
            compare_at_inr: compareAtInr,
            stock: Number(body.stock || 50),
          },
        ],
      };
      addLocalProduct(product);
      invalidateCatalogCache();
      return NextResponse.json({ product });
    }

    const admin = createAdminSupabase()!;
    const { data: prod, error: prodErr } = await admin
      .from("products")
      .insert({
        slug: `${slug}-${Date.now().toString().slice(-3)}`,
        name: body.name.trim(),
        subtitle: body.subtitle?.trim() || "Signature Fragrance",
        category: body.category || "Smoked Oud & Spice",
        concentration: body.concentration || "Extrait de Parfum (35% Oil)",
        longevity: body.longevity?.trim() || "48–72 Hours",
        description:
          body.description?.trim() || "Small-batch fragrance by Boskin.",
        top_notes: splitNotes(body.topNotes || "Bergamot, Saffron"),
        heart_notes: splitNotes(body.heartNotes || "Rose, Agarwood"),
        base_notes: splitNotes(body.baseNotes || "Amber, Sandalwood"),
        image_url: imageUrl,
        is_featured: true,
        is_active: true,
      })
      .select("*")
      .single();

    if (prodErr || !prod) {
      return NextResponse.json(
        { error: prodErr?.message || "Failed to add perfume." },
        { status: 500 }
      );
    }

    const { data: variant } = await admin
      .from("product_variants")
      .insert({
        product_id: prod.id,
        size_ml: body.sizeMl.trim(),
        sku,
        price_inr: priceInr,
        compare_at_inr: compareAtInr,
        stock: Number(body.stock || 50),
      })
      .select("*")
      .single();

    invalidateCatalogCache();

    return NextResponse.json({
      product: { ...prod, variants: variant ? [variant] : [] },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      name?: string;
      subtitle?: string;
      category?: string;
      concentration?: string;
      longevity?: string;
      imageUrl?: string;
      isActive?: boolean;
      variants?: Array<{
        id: string;
        price_inr?: number;
        compare_at_inr?: number | null;
        stock?: number;
      }>;
    };

    if (!body.id) {
      return NextResponse.json(
        { error: "Product ID is required." },
        { status: 400 }
      );
    }

    if (!isSupabaseAdminConfigured()) {
      const updated = updateLocalProduct({
        id: body.id,
        name: body.name,
        subtitle: body.subtitle,
        category: body.category,
        concentration: body.concentration,
        longevity: body.longevity,
        image_url: body.imageUrl,
        is_active: body.isActive,
        variants: body.variants,
      });
      if (!updated) {
        return NextResponse.json({ error: "Product not found." }, { status: 404 });
      }
      invalidateCatalogCache();
      return NextResponse.json({ product: updated });
    }

    const admin = createAdminSupabase()!;
    const productPatch: Record<string, unknown> = {};
    if (body.name !== undefined) productPatch.name = body.name.trim();
    if (body.subtitle !== undefined) productPatch.subtitle = body.subtitle.trim();
    if (body.category !== undefined) productPatch.category = body.category.trim();
    if (body.concentration !== undefined)
      productPatch.concentration = body.concentration.trim();
    if (body.longevity !== undefined) productPatch.longevity = body.longevity.trim();
    if (body.imageUrl !== undefined) productPatch.image_url = body.imageUrl.trim();
    if (body.isActive !== undefined) productPatch.is_active = body.isActive;

    if (Object.keys(productPatch).length > 0) {
      const { error: prodErr } = await admin
        .from("products")
        .update(productPatch)
        .eq("id", body.id);
      if (prodErr) {
        return NextResponse.json({ error: prodErr.message }, { status: 500 });
      }
    }

    if (Array.isArray(body.variants)) {
      for (const v of body.variants) {
        if (!v.id) continue;
        const vPatch: Record<string, unknown> = {};
        if (v.price_inr !== undefined) vPatch.price_inr = Math.max(1, Number(v.price_inr));
        if (v.compare_at_inr !== undefined)
          vPatch.compare_at_inr =
            v.compare_at_inr && Number(v.compare_at_inr) > 0
              ? Number(v.compare_at_inr)
              : null;
        if (v.stock !== undefined) vPatch.stock = Math.max(0, Number(v.stock));
        if (Object.keys(vPatch).length > 0) {
          const { error: vErr } = await admin
            .from("product_variants")
            .update(vPatch)
            .eq("id", v.id);
          if (vErr) {
            return NextResponse.json({ error: vErr.message }, { status: 500 });
          }
        }
      }
    }

    const { data: updated } = await admin
      .from("products")
      .select("*, variants:product_variants(*)")
      .eq("id", body.id)
      .single();

    invalidateCatalogCache();
    return NextResponse.json({ product: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as { id?: string };
    if (!body.id) {
      return NextResponse.json(
        { error: "Product ID is required." },
        { status: 400 }
      );
    }

    if (!isSupabaseAdminConfigured()) {
      const deleted = deleteLocalProduct(body.id);
      if (!deleted) {
        return NextResponse.json({ error: "Product not found." }, { status: 404 });
      }
      invalidateCatalogCache();
      return NextResponse.json({ deleted: true });
    }

    const admin = createAdminSupabase()!;
    const { error } = await admin.from("products").delete().eq("id", body.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    invalidateCatalogCache();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete product." },
      { status: 500 }
    );
  }
}
