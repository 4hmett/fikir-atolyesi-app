import type { InputHTMLAttributes } from "react";

/**
 * iOS anahtarı (toggle): 51×31, açıkken yeşil, beyaz düğme 27px.
 * Gerçek bir checkbox'tır; formlarla JS olmadan çalışır. Bir <label> içinde kullanılır.
 */
export function Anahtar({ className = "", ...p }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <span className={`relative inline-flex flex-none ${className}`}>
      <input type="checkbox" role="switch" className="peer sr-only" {...p} />
      <span
        aria-hidden="true"
        className="relative h-[31px] w-[51px] rounded-full bg-fill-2 transition-colors duration-200 ease-out peer-checked:bg-green peer-disabled:opacity-50 peer-focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--c-blue)_40%,transparent)] after:absolute after:top-[2px] after:left-[2px] after:size-[27px] after:rounded-full after:bg-white after:shadow-[0_3px_8px_rgba(0,0,0,.15),0_1px_1px_rgba(0,0,0,.16),0_0_0_0.5px_rgba(0,0,0,.04)] after:transition-transform after:duration-200 after:ease-[cubic-bezier(.3,.7,.4,1.2)] peer-checked:after:translate-x-[20px]"
      />
    </span>
  );
}
