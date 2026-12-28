import type { MouseEvent } from "react";

/**
 * Smooth-scrolls to a homepage section without appending `#section` to the browser URL bar.
 */
export function scrollToSection(href: string, e?: MouseEvent<HTMLElement>) {
  if (!href.startsWith("#")) return;
  e?.preventDefault();

  if (href === "#") return;
  if (href === "#home") {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  const target = document.querySelector(href);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}
