import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#2a241d] bg-[#090807] text-[#a69984]">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <p className="font-display text-xl tracking-[0.24em] text-[#ead09a]">
            BOSKING
          </p>
          <p className="mt-2 text-xs leading-relaxed">
            Small-batch Extrait &amp; Eau de Parfum creations crafted for
            lasting projection and modern royalty.
          </p>
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead09a]">
            Store
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs">
            <li>
              <Link href="/#collection" className="hover:text-[#ead09a]">
                Signature Perfumes
              </Link>
            </li>
            <li>
              <Link
                href="/products/bosking-sniper"
                className="hover:text-[#ead09a]"
              >
                Bosking Sniper
              </Link>
            </li>
            <li>
              <Link
                href="/products/bosking-discovery-set"
                className="hover:text-[#ead09a]"
              >
                Discovery Vault
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:text-[#ead09a]">
                Checkout
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead09a]">
            Customer Care
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs">
            <li>
              <Link href="/track" className="hover:text-[#ead09a]">
                Track Your Order
              </Link>
            </li>
            <li>
              <Link
                href="/track#authenticity"
                className="hover:text-[#ead09a]"
              >
                Verify Batch Code
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-[#ead09a]">
                Login / Email OTP
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-[#ead09a]">
                My Account
              </Link>
            </li>
          </ul>
        </div>

        <div className="col-span-2 lg:col-span-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead09a]">
            Shipping &amp; Care
          </h3>
          <p className="mt-2.5 text-xs leading-relaxed">
            Shipped via fragrance-approved surface couriers in shockproof
            packaging. 7-day transit damage replacement.
          </p>
        </div>
      </div>

      <div className="border-t border-[#1e1a15] px-4 py-3 text-center text-[11px] text-[#7c705f]">
        © {new Date().getFullYear()} Bosking Perfumes. All rights reserved.
      </div>
    </footer>
  );
}
