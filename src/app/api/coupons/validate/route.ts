import { NextResponse } from "next/server";
import {
  calculateCouponDiscount,
  findActiveCouponByCode,
  normalizeCouponCode,
} from "@/lib/coupons";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      code?: string;
      subtotalInr?: number;
    };

    const code = normalizeCouponCode(body.code || "");
    const subtotalInr = Math.max(0, Number(body.subtotalInr || 0));

    if (!code) {
      return NextResponse.json(
        { error: "Enter a coupon code." },
        { status: 400 }
      );
    }

    const coupon = await findActiveCouponByCode(code);
    if (!coupon) {
      return NextResponse.json(
        { error: "Invalid or expired coupon code." },
        { status: 404 }
      );
    }

    const check = calculateCouponDiscount(coupon, subtotalInr);
    if (!check.valid) {
      return NextResponse.json(
        { error: check.reason || "Coupon cannot be applied to this order." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      coupon: {
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value,
      },
      discountInr: check.discountInr,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not verify coupon." },
      { status: 400 }
    );
  }
}
