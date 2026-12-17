"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { getCartItemKey, useCart } from "@/components/CartProvider";
import { LUXURY_EASE } from "@/components/motion/MotionPrimitives";
import {
  FREE_SHIPPING_THRESHOLD_INR,
  STANDARD_SHIPPING_FEE_INR,
  formatINR,
} from "@/lib/constants";

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    subtotalInr,
  } = useCart();

  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD_INR - subtotalInr);
  const shippingFee =
    subtotalInr >= FREE_SHIPPING_THRESHOLD_INR || subtotalInr === 0
      ? 0
      : STANDARD_SHIPPING_FEE_INR;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={closeCart}
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#2a241d] bg-[#110f0d] text-[#f5efe6] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#2a241d] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#c8a46b]" />
                <h2 className="font-display text-xl tracking-wide text-[#ead09a]">
                  Your Fragrance Bag
                </h2>
              </div>
              <button
                onClick={closeCart}
                aria-label="Close bag"
                className="rounded-full p-1.5 text-[#a69984] transition hover:bg-[#1c1815] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {items.length > 0 && (
              <div className="border-b border-[#2a241d] bg-[#171411] px-5 py-2 text-xs text-[#cbb896]">
                {remainingForFree === 0 ? (
                  <span>You unlocked complimentary express surface shipping!</span>
                ) : (
                  <span>
                    Add <strong>{formatINR(remainingForFree)}</strong> more for
                    free shipping.
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="mb-3 h-12 w-12 text-[#3b3227]" />
                  <p className="font-display text-xl text-[#ead09a]">
                    Your bag is empty
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[#a69984]">
                    Explore Sniper, Phantom, Venom, or Royal to build your
                    signature wardrobe.
                  </p>
                  <Link
                    href="/#collection"
                    onClick={closeCart}
                    className="mt-6 rounded-full border border-[#c8a46b] px-6 py-2.5 text-xs font-medium uppercase tracking-widest text-[#ead09a] transition hover:bg-[#c8a46b] hover:text-[#0b0a09]"
                  >
                    Explore Fragrances
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  <AnimatePresence initial={false}>
                    {items.map((item) => {
                      const itemKey = getCartItemKey(item);
                      return (
                      <motion.li
                        key={itemKey}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 40 }}
                        transition={{ duration: 0.25, ease: LUXURY_EASE }}
                        className="flex gap-3.5 rounded-xl border border-[#2a241d] bg-[#161310] p-3"
                      >
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          width={80}
                          height={96}
                          className="h-20 w-20 rounded-lg border border-[#2a241d] object-cover"
                        />
                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link
                                href={`/products/${item.slug}`}
                                onClick={closeCart}
                                className="font-display text-base font-bold leading-tight text-[#f5efe6] hover:text-[#ead09a]"
                              >
                                {item.name}
                              </Link>
                              <p className="mt-0.5 text-xs text-[#a69984]">
                                {item.sizeMl}
                              </p>
                            </div>
                            <button
                              onClick={() => removeItem(itemKey)}
                              aria-label={`Remove ${item.name}`}
                              className="text-[#7c705f] transition hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="flex items-center rounded-full border border-[#2a241d] bg-[#0b0a09]">
                              <button
                                onClick={() =>
                                  updateQuantity(itemKey, item.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                                className="p-1.5 text-[#a69984] hover:text-white"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-7 text-center text-xs font-medium">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() =>
                                  updateQuantity(itemKey, item.quantity + 1)
                                }
                                aria-label="Increase quantity"
                                className="p-1.5 text-[#a69984] hover:text-white"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="text-sm font-semibold text-[#ead09a]">
                              {formatINR(item.priceInr * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-[#2a241d] bg-[#141210] px-5 py-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#a69984]">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotalInr)}</span>
                  </div>
                  <div className="flex justify-between text-[#a69984]">
                    <span>Shipping</span>
                    <span>
                      {shippingFee === 0 ? "Free" : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#2a241d] pt-2 text-base font-semibold text-[#f5efe6]">
                    <span>Total</span>
                    <span className="text-[#ead09a]">
                      {formatINR(subtotalInr + shippingFee)}
                    </span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="mt-4 block w-full rounded-full bg-[#c8a46b] py-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-[#0b0a09] transition hover:bg-[#ead09a]"
                >
                  Proceed to Checkout
                </Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
