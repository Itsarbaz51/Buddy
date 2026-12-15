import React from "react";
import Link from "next/link";
import Image from "next/image";

import {
  Heart,
  ArrowUpRight,
  ArrowUp,
  ShieldCheck,
  MapPin,
  UsersRound,
  Compass,
  CircleHelp,
} from "lucide-react";

import { AuroraText } from "./ui/aurora-text";

// ============================================
// FOOTER LINKS
// ============================================

const exploreLinks = [
  { name: "Home", href: "/#home" },
  { name: "Explore Experiences", href: "/#explore" },
  { name: "How It Works", href: "/#how-it-works" },
  { name: "About Buddy", href: "/#about" },
];

const accountLinks = [
  { name: "Create Account", href: "/register" },
  { name: "Login", href: "/login" },
  { name: "Become a Companion", href: "/register" },
  { name: "Find a Companion", href: "/register" },
];

const supportLinks = [
  { name: "Frequently Asked Questions", href: "/#faq" },
  { name: "Safety Information", href: "/#faq" },
  { name: "Membership Information", href: "/#faq" },
  { name: "Contact & Support", href: "/#contact" },
];

// ============================================
// FIX: CACHE CURRENT YEAR FOR NEXT.JS 16
// ============================================

async function getCurrentYear() {
  "use cache";

  return new Date().getFullYear();
}

// ============================================
// FOOTER COMPONENT
// ============================================

export default async function Footer() {
  const currentYear = await getCurrentYear();

  return (
    <footer
      id="contact"
      className="relative scroll-mt-24 overflow-hidden bg-[#0b1020] text-white"
    >
      {/* BACKGROUND GLOW */}

      <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-violet-600/10 blur-[100px]" />

      <div className="pointer-events-none absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-blue-600/10 blur-[100px]" />

      <div className="relative mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8">
        {/* MAIN FOOTER */}

        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-8">
          {/* BRAND INFORMATION */}

          <div className="min-w-0">
            <Link
              href="/#home"
              className="inline-flex items-center gap-3"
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

              <div>
                <h2 className="text-2xl font-black tracking-tight">
                  <AuroraText>Buddy</AuroraText>
                </h2>

                <p className="mt-0.5 text-[9px] font-semibold tracking-widest text-slate-400">
                  MEET. CONNECT. ENJOY.
                </p>
              </div>
            </Link>

            <p className="mt-6 max-w-sm text-sm leading-7 text-slate-400">
              Discover meaningful connections, share
              memorable experiences and enjoy respectful
              social companionship with Buddy.
            </p>

            <div className="mt-5 flex items-center gap-2 text-sm text-slate-400">
              <MapPin
                size={17}
                className="text-violet-400"
              />

              Made for connections in India.
            </div>

            <Link
              href="/register"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-1"
            >
              Join Buddy

              <ArrowUpRight size={17} />
            </Link>
          </div>

          {/* EXPLORE LINKS */}

          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white">
              <Compass
                size={17}
                className="text-violet-400"
              />

              Explore
            </h3>

            <div className="mt-5 space-y-4">
              {exploreLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="group flex w-fit items-center gap-2 text-sm text-slate-400 transition hover:text-violet-300"
                >
                  {link.name}

                  <ArrowUpRight
                    size={13}
                    className="opacity-0 transition group-hover:opacity-100"
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* ACCOUNT LINKS */}

          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white">
              <UsersRound
                size={17}
                className="text-violet-400"
              />

              Your Account
            </h3>

            <div className="mt-5 space-y-4">
              {accountLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="group flex w-fit items-center gap-2 text-sm text-slate-400 transition hover:text-violet-300"
                >
                  {link.name}

                  <ArrowUpRight
                    size={13}
                    className="opacity-0 transition group-hover:opacity-100"
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* HELP AND SUPPORT */}

          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white">
              <CircleHelp
                size={17}
                className="text-violet-400"
              />

              Help & Support
            </h3>

            <div className="mt-5 space-y-4">
              {supportLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="group flex w-fit items-center gap-2 text-sm text-slate-400 transition hover:text-violet-300"
                >
                  {link.name}

                  <ArrowUpRight
                    size={13}
                    className="opacity-0 transition group-hover:opacity-100"
                  />
                </Link>
              ))}
            </div>

            <p className="mt-5 text-xs leading-6 text-slate-500">
              Visit our FAQ for information about
              accounts, bookings and memberships.
            </p>
          </div>
        </div>

        {/* SAFETY NOTICE */}

        <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 sm:mt-12 sm:flex-row sm:items-center sm:p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400">
            <ShieldCheck size={26} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-white">
              A respectful space for everyone.
            </h3>

            <p className="mt-1 text-xs leading-6 text-slate-400">
              BuddyGFBF is a non-sexual social
              companionship platform exclusively for
              adults aged 18 and above. All interactions
              must respect consent, personal boundaries
              and applicable laws.
            </p>
          </div>

          <span className="flex w-fit shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-slate-300">
            <ShieldCheck
              size={15}
              className="text-emerald-400"
            />

            Adults 18+
          </span>
        </div>

        {/* COPYRIGHT SECTION */}

        <div className="mt-10 flex flex-col items-center justify-between gap-5 border-t border-white/10 py-6 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-xs leading-6 text-slate-400 sm:text-sm">
              © {currentYear} BuddyGFBF.
              All rights reserved.
            </p>

            <p className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-500 sm:justify-start">
              Made with

              <Heart
                size={13}
                fill="currentColor"
                className="text-rose-500"
              />

              for meaningful connections.
            </p>
          </div>

          <Link
            href="/#home"
            className="group flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            Back to Top

            <ArrowUp
              size={16}
              className="transition-transform group-hover:-translate-y-1"
            />
          </Link>
        </div>
      </div>
    </footer>
  );
}