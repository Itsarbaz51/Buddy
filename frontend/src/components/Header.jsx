
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

import {
  Menu,
  X,
  ArrowUpRight,
  ArrowRight,
  LogIn,
  ShieldCheck,
  Heart,
} from "lucide-react";
import { AuroraText } from "./ui/aurora-text";

const navLinks = [
  { name: "Home", href: "/#home" },
  { name: "Explore", href: "/#explore" },
  { name: "How It Works", href: "/#how-it-works" },
  { name: "About Us", href: "/#about" },
  { name: "Contact", href: "/#contact" },
];

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const closeMenu = () => setIsOpen(false);

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur-xl transition-all duration-300 ${
        scrolled
          ? "border-slate-200 shadow-sm"
          : "border-slate-100"
      }`}
    >
      <div className="mx-auto flex h-17 max-w-7xl items-center justify-between gap-3 px-3 sm:h-20 sm:px-6 lg:px-8">

        {/* LOGO */}

        <Link
          href="/#home"
          onClick={closeMenu}
          className="flex min-w-0 shrink-0 items-center gap-2"
        >
          <div className="-ml-3 -translate-y-1 flex h-14 w-14 shrink-0 items-center justify-center sm:-ml-5 sm:h-16 sm:w-16">
  <Image
    src="/logo.png"
    alt="Buddy Logo"
    width={64}
    height={64}
    priority
    className="h-full w-full object-contain"
  />
</div>

          <div className="leading-tight">

            <span className="block text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
              <AuroraText>Buddy</AuroraText>
            </span>

            <span className="block text-[8px] font-bold tracking-widest text-slate-400 sm:text-[9px]">
              MEET. CONNECT. ENJOY.
            </span>

          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 lg:flex xl:gap-8"
        >
          {navLinks.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className="group relative whitespace-nowrap py-2 text-sm font-semibold text-slate-600 transition hover:text-violet-600"
            >
              {link.name}

              <span className="absolute bottom-0 left-0 h-0.5 w-0 rounded-full bg-violet-600 transition-all duration-300 group-hover:w-full" />
            </Link>
          ))}
        </nav>

        {/* DESKTOP BUTTONS */}

        <div className="hidden shrink-0 items-center gap-2 lg:flex">

          <Link
            href="/login"
            className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 hover:text-violet-600"
          >
            <LogIn size={17} />
            Login
          </Link>

          <Link
            href="/register"
            className="group flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5"
          >
            Get Started

            <ArrowUpRight
              size={17}
              className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>

        </div>

        {/* MOBILE ACTIONS */}

        <div className="flex shrink-0 items-center gap-2 lg:hidden">

          <Link
            href="/register"
            className="hidden rounded-lg bg-violet-600 px-3 py-2.5 text-xs font-bold text-white min-[400px]:inline-flex"
          >
            Join Now
          </Link>

          <button
            type="button"
            onClick={() => setIsOpen((previous) => !previous)}
            aria-label={
              isOpen
                ? "Close navigation"
                : "Open navigation"
            }
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 transition hover:bg-violet-50 hover:text-violet-600"
          >
            {isOpen ? (
              <X size={22} />
            ) : (
              <Menu size={22} />
            )}
          </button>

        </div>

      </div>

      {/* MOBILE MENU */}

      {isOpen && (
        <div
          id="mobile-navigation"
          className="max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-slate-100 bg-white lg:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="mx-auto max-w-7xl space-y-1 p-4"
          >
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={closeMenu}
                className="flex items-center justify-between rounded-xl px-4 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-violet-50 hover:text-violet-600"
              >
                {link.name}

                <ArrowRight
                  size={16}
                  className="text-slate-400"
                />
              </Link>
            ))}

            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">

              <Link
                href="/login"
                onClick={closeMenu}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-3.5 text-sm font-bold text-slate-700"
              >
                <LogIn size={17} />
                Login
              </Link>

              <Link
                href="/register"
                onClick={closeMenu}
                className="flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-violet-600 px-3 py-3.5 text-sm font-bold text-white"
              >
                Join Now
                <Heart size={15} />
              </Link>

            </div>

            <div className="mt-4 flex items-start gap-3 rounded-xl bg-violet-50 p-3">

              <ShieldCheck
                size={21}
                className="shrink-0 text-violet-600"
              />

              <p className="text-xs leading-relaxed text-slate-600">
                A respectful, non-sexual companionship
                platform exclusively for adults aged 18
                and above.
              </p>

            </div>

          </nav>
        </div>
      )}

    </header>
  );
}
