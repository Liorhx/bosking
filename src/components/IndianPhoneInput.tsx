"use client";

import { extractIndianDigits } from "@/lib/constants";

interface IndianPhoneInputProps {
  value: string;
  onChange: (digits: string) => void;
  required?: boolean;
  placeholder?: string;
  wrapperClassName?: string;
  inputClassName?: string;
  prefixClassName?: string;
}

export function IndianPhoneInput({
  value,
  onChange,
  required = true,
  placeholder = "98765 43210",
  wrapperClassName = "flex w-full items-center overflow-hidden rounded-xl border border-[#2a241d] bg-[#0b0a09] focus-within:border-[#c8a46b]",
  inputClassName = "w-full min-w-0 bg-transparent px-3 py-2.5 text-sm text-[#f5efe6] placeholder:text-[#6d6253] focus:outline-none",
  prefixClassName = "shrink-0 select-none border-r border-[#2a241d] bg-[#141210] px-3 py-2.5 text-xs font-semibold tracking-wide text-[#ead09a]",
}: IndianPhoneInputProps) {
  return (
    <div className={wrapperClassName}>
      <span className={prefixClassName} aria-hidden="true">
        +91
      </span>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        required={required}
        maxLength={14}
        value={value}
        onChange={(e) => onChange(extractIndianDigits(e.target.value))}
        placeholder={placeholder}
        className={inputClassName}
      />
    </div>
  );
}
