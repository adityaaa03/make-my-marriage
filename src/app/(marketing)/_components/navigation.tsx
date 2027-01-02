"use client";

import { Menu } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { PreviewNotice } from "./preview-notice";

const links = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#faq", label: "FAQ" },
];

function Login({
  menuButton,
  onClick,
}: {
  menuButton?: RefObject<HTMLButtonElement | null>;
  onClick?: () => void;
}) {
  return (
    <PreviewNotice action="Log In" returnFocus={menuButton}>
      <button
        type="button"
        onClick={onClick}
        className="min-h-11 text-left font-medium text-forest hover:underline"
      >
        Log In
      </button>
    </PreviewNotice>
  );
}

function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: Event) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    }

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [open]);

  return (
    <div ref={menu} className="md:hidden">
      <button
        type="button"
        ref={menuButton}
        aria-controls="mobile-navigation"
        aria-expanded={open}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen((current) => !current)}
        className="grid size-11 place-items-center rounded-xl border border-line bg-white hover:bg-sage"
      >
        <Menu size={20} />
      </button>
      <nav
        id="mobile-navigation"
        hidden={!open}
        aria-label="Mobile"
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto border-b border-line bg-white px-5 py-3 text-[15px] shadow-preview"
      >
        {links.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className="block border-b border-line py-3 font-semibold"
          >
            {label}
          </a>
        ))}
        <Login menuButton={menuButton} onClick={() => setOpen(false)} />
      </nav>
    </div>
  );
}

export function Navigation() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-ivory/95 backdrop-blur-sm">
      <div className="page-width flex h-[71px] items-center justify-between gap-2 text-sm md:h-[79px]">
        <a href="#top" className="inline-flex text-forest">
          <BrandLogo />
        </a>
        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 font-medium text-muted md:flex lg:gap-8"
        >
          {links.map(({ href, label }) => (
            <a key={href} href={href} className="py-3 hover:text-forest">
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2 md:gap-5 lg:gap-6">
          <div className="hidden md:block">
            <Login />
          </div>
          <PreviewNotice action="Plan My Wedding">
            <button
              type="button"
              aria-label="Plan My Wedding"
              className="min-h-11 rounded-xl bg-forest px-3.5 font-semibold text-ivory hover:bg-emerald-deep focus-visible:outline-forest motion-safe:transition-colors sm:px-5 sm:text-[15px]"
            >
              Plan<span className="hidden sm:inline"> My Wedding</span>
            </button>
          </PreviewNotice>
          <MobileNavigation />
        </div>
      </div>
    </header>
  );
}
