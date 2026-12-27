export type TrackingStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "razorpay" | "partial_cod";
export type PaymentStatus = "pending" | "paid" | "failed";
export type DiscountType = "percent" | "flat";

export interface Coupon {
  id: string;
  code: string;
  discount_type: DiscountType;
  discount_value: number;
  min_order_inr: number;
  max_discount_inr: number | null;
  max_uses?: number | null;
  expires_at?: string | null;
  is_active: boolean;
  used_count: number;
  created_at: string;
}

export interface CustomerProfile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  avatar_url?: string | null;
  role: "customer" | "admin";
  default_address?: ShippingAddress | null;
  last_login_at?: string | null;
  created_at?: string | null;
  orders_count?: number;
  total_spent_inr?: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  size_ml: string;
  sku: string;
  price_inr: number;
  compare_at_inr: number | null;
  stock: number;
  image_url?: string | null;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  concentration: string;
  description: string;
  top_notes: string[];
  heart_notes: string[];
  base_notes: string[];
  longevity: string;
  occasion: string;
  image_url: string;
  is_featured: boolean;
  is_active: boolean;
  variants: ProductVariant[];
}

export interface ShippingAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderItem {
  id?: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  size_ml: string;
  quantity: number;
  unit_price_inr: number;
}

export interface OrderTrackingEvent {
  id: string;
  order_id?: string;
  status: string;
  title: string;
  description: string;
  location?: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_email: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: ShippingAddress;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_gateway_order_id?: string | null;
  payment_gateway_payment_id?: string | null;
  advance_paid_inr?: number;
  cod_balance_inr?: number;
  subtotal_inr: number;
  discount_inr?: number;
  coupon_code?: string | null;
  shipping_inr: number;
  total_inr: number;
  tracking_status: TrackingStatus;
  courier_name?: string | null;
  tracking_number?: string | null;
  tracking_url?: string | null;
  estimated_delivery?: string | null;
  created_at: string;
  updated_at?: string;
  items?: OrderItem[];
  events?: OrderTrackingEvent[];
}

export interface ProductBatch {
  id: string;
  batch_code: string;
  product_name: string;
  size_ml: string;
  manufactured_date: string;
  expiry_date: string;
  origin: string;
  is_authentic: boolean;
}

export interface CartItem {
  cartKey?: string;
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  sizeMl: string;
  priceInr: number;
  imageUrl: string;
  quantity: number;
}

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: "customer" | "admin";
  defaultAddress?: ShippingAddress | null;
  isDemo?: boolean;
}

export interface ReviewMediaItem {
  type: "image" | "video";
  url: string;
  posterUrl?: string | null;
  width?: number;
  height?: number;
  bytes?: number;
}

export interface ProductReview {
  id: string;
  product_slug: string;
  product_name: string;
  user_id: string | null;
  author_name: string;
  author_avatar_url?: string | null;
  rating: number;
  title?: string | null;
  comment: string;
  media: ReviewMediaItem[];
  is_verified_buyer?: boolean;
  is_approved: boolean;
  created_at: string;
}
