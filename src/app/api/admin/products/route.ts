import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUserSummary } from "@/lib/auth-server";
import { addLocalProduct } from "@/lib/demo-store";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminSupabase } from "@/lib/supabase/server";
import type { Product } from "@/types";

export async function POST(request: Request) {
  const user = await getCurrentUserSummary();
  if (user?.role !== "admin") {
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
      description: string;
      topNotes: string;
      heartNotes: string;
      baseNotes: string;
      sizeMl: string;
      priceInr: number;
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

    if (!isSupabaseAdminConfigured()) {
      const prodId = `prod-${Date.now()}`;
      const product: Product = {
        id: prodId,
        slug: `${slug}-${Date.now().toString().slice(-3)}`,
        name: body.name.trim(),
        subtitle: body.subtitle?.trim() || "Signature Fragrance",
        category: body.category || "Smoked Oud & Spice",
        concentration: body.concentration || "Eau de Parfum",
        description:
          body.description?.trim() ||
          "Small-batch fragrance by Boskin.",
        top_notes: splitNotes(body.topNotes || "Bergamot, Saffron"),
        heart_notes: splitNotes(body.heartNotes || "Rose, Agarwood"),
        base_notes: splitNotes(body.baseNotes || "Amber, Sandalwood"),
        longevity: "48–72 Hours",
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
            price_inr: Number(body.priceInr),
            compare_at_inr: Math.round(Number(body.priceInr) * 1.2),
            stock: Number(body.stock || 50),
          },
        ],
      };
      addLocalProduct(product);
      revalidatePath("/");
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
        concentration: body.concentration || "Eau de Parfum",
        description:
          body.description?.trim() ||
          "Small-batch fragrance by Boskin.",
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
        price_inr: Number(body.priceInr),
        compare_at_inr: Math.round(Number(body.priceInr) * 1.2),
        stock: Number(body.stock || 50),
      })
      .select("*")
      .single();

    revalidatePath("/");
    revalidatePath("/products/[slug]", "page");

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
