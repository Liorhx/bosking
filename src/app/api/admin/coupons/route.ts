import { NextResponse } from "next/server";
import { getCurrentUserSummary } from "@/lib/auth-server";
import {
  createCoupon,
  listCoupons,
  removeCoupon,
  toggleCoupon,
  updateCoupon,
} from "@/lib/coupons";
import type { DiscountType } from "@/types";

async function requireAdmin() {
  const user = await getCurrentUserSummary();
  return user?.role === "admin";
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }

  const result = await listCoupons();
  return NextResponse.json(result);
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
      code?: string;
      discountType?: DiscountType;
      discountValue?: number;
      minOrderInr?: number;
      maxDiscountInr?: number | null;
      maxUses?: number | null;
      expiresAt?: string | null;
    };

    const discountType: DiscountType =
      body.discountType === "flat" ? "flat" : "percent";

    const result = await createCoupon({
      code: body.code || "",
      discountType,
      discountValue: Number(body.discountValue || 0),
      minOrderInr: Number(body.minOrderInr || 0),
      maxDiscountInr: body.maxDiscountInr ? Number(body.maxDiscountInr) : null,
      maxUses: body.maxUses ? Number(body.maxUses) : null,
      expiresAt: body.expiresAt || null,
    });

    if (result.error || !result.coupon) {
      return NextResponse.json(
        { error: result.error || "Could not create coupon." },
        { status: 400 }
      );
    }

    return NextResponse.json({ coupon: result.coupon });
  } catch {
    return NextResponse.json(
      { error: "Invalid coupon request." },
      { status: 400 }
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
      isActive?: boolean;
      discountType?: DiscountType;
      discountValue?: number;
      minOrderInr?: number;
      maxDiscountInr?: number | null;
      maxUses?: number | null;
      expiresAt?: string | null;
    };

    if (!body.id) {
      return NextResponse.json(
        { error: "Coupon ID is required." },
        { status: 400 }
      );
    }

    const hasFieldEdits =
      body.discountType !== undefined ||
      body.discountValue !== undefined ||
      body.minOrderInr !== undefined ||
      body.maxDiscountInr !== undefined ||
      body.maxUses !== undefined ||
      body.expiresAt !== undefined;

    const result = hasFieldEdits
      ? await updateCoupon({
          id: body.id,
          isActive: body.isActive,
          discountType: body.discountType,
          discountValue: body.discountValue,
          minOrderInr: body.minOrderInr,
          maxDiscountInr: body.maxDiscountInr,
          maxUses: body.maxUses,
          expiresAt: body.expiresAt,
        })
      : await toggleCoupon(body.id, Boolean(body.isActive));

    if (result.error || !result.coupon) {
      return NextResponse.json(
        { error: result.error || "Coupon not found." },
        { status: 400 }
      );
    }

    return NextResponse.json({ coupon: result.coupon });
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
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
        { error: "Coupon ID is required." },
        { status: 400 }
      );
    }

    const result = await removeCoupon(body.id);
    if (!result.deleted) {
      return NextResponse.json(
        { error: result.error || "Failed to delete coupon." },
        { status: 400 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }
}
