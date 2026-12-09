import type { MouseEvent } from "react";
import { cn } from "@/lib/utils";

interface SkipToContentProps {
  targetId?: string;
  label?: string;
  className?: string;
}

/** Keyboard-accessible bypass link that jumps past navigation to the main content region. */
export function SkipToContent({
  targetId = "main-content",
  label = "Skip to main content",
  className,
}: SkipToContentProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(targetId);
    if (!target) return;
    event.preventDefault();
    if (!target.hasAttribute("tabindex")) {
      target.setAttribute("tabindex", "-1");
    }
    target.focus({ preventScroll: false });
    target.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  return (
    <a
      href={`#${targetId}`}
      onClick={handleClick}
      className={cn(
        "sr-only focus:not-sr-only focus:pointer-events-auto focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-full focus:bg-[#0F172A] focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2",
        className,
      )}
    >
      {label}
    </a>
  );
}
