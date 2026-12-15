import React from "react";
import Link from "next/link";
import Image from "next/image";

import {
  Heart,
  ArrowUp,
  ArrowUpRight,
  ShieldCheck,
  Mail,
  MapPin,
} from "lucide-react";

import { AuroraText } from "./ui/aurora-text";

// ============================================
// FOOTER LINKS
// ============================================

const exploreLinks = [
  { name: "Home", href: "/#home" },
  { name: "Explore", href: "/#explore" },
  { name: "How It Works", href: "/#how-it-works" },
  { name: "About Us", href: "/#about" },
];

const accountLinks = [
  { name: "Login", href: "/login" },
  { name: "Create Account", href: "/register" },
  { name: "Become a Companion", href: "/register" },
];

const supportLinks = [
  { name: "FAQs", href: "/#faq" },
  {
    name: "Terms & Conditions",
    href: "/terms-and-conditions",
  },
  {
    name: "Privacy Policy",
    href: "/privacy-policy",
  },
];

// ============================================
// CURRENT YEAR - NEXT.JS 16
// ============================================

async function getCurrentYear() {
  "use cache";

  return new Date().getFullYear();
}

// ============================================
// INSTAGRAM ICON
// ============================================

function InstagramIcon({ size = 18 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle
        cx="17.5"
        cy="6.5"
        r="1"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

// ============================================
// REUSABLE FOOTER LINKS
// ============================================

function FooterLinks({ title, links }) {
  return (
    <div className="min-w-0">
      <h3 className="text-sm font-bold text-white">
        {title}
      </h3>

      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.name}>
            <Link
              href={link.href}
              className="text-sm leading-6 text-slate-400 transition hover:text-violet-300"
            >
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ============================================
// FOOTER COMPONENT
// ============================================

export default async function Footer() {
  const currentYear = await getCurrentYear();

  return (
    <footer
      id="contact"
      className="scroll-mt-24 bg-[#0b1020] text-white"
    >
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">

        {/* ============================================ */}
        {/* MAIN FOOTER */}
        {/* ============================================ */}

        <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 sm:gap-8 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.6fr]">

          {/* BRAND INFORMATION */}

          <div className="col-span-2 min-w-0 sm:col-span-3 lg:col-span-1">

            <Link
              href="/#home"
              className="inline-flex items-center gap-1"
            >
              <div className="-ml-3 -translate-y-1 flex h-14 w-14 shrink-0 items-center justify-center sm:-ml-5 sm:h-16 sm:w-16">
                <Image
                  src="/logo.png"
                  alt="Buddy Logo"
                  width={64}
                  height={64}
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="leading-tight">
                <h2 className="text-2xl font-black tracking-tight">
                  <AuroraText>Buddy</AuroraText>
                </h2>

                <p className="mt-0.5 text-[9px] font-semibold tracking-widest text-slate-400">
                  MEET. CONNECT. ENJOY.
                </p>
              </div>
            </Link>

            <p className="mt-2 max-w-xs text-sm leading-6 text-slate-400">
              Meaningful connections and memorable
              experiences with respectful companionship.
            </p>

            <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              <MapPin
                size={15}
                className="shrink-0 text-violet-400"
              />

              Made for India.
            </div>

            {/* <Link
              href="/register"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700"
            >
              Join Buddy
              <ArrowUpRight size={15} />
            </Link> */}

          </div>

          {/* EXPLORE LINKS */}

          <FooterLinks
            title="Explore"
            links={exploreLinks}
          />

          {/* ACCOUNT LINKS */}

          <FooterLinks
            title="Your Account"
            links={accountLinks}
          />

          {/* LEGAL & SUPPORT LINKS */}

          {/* <FooterLinks
            title="Help & Legal"
            links={supportLinks}
          /> */}

          {/* ============================================ */}
          {/* CONTACT INFORMATION */}
          {/* ============================================ */}

          <div className="col-span-2 min-w-0 sm:col-span-3 lg:col-span-1">

            <h3 className="text-sm font-bold text-white">
              Connect With Us
            </h3>

            <div className="mt-4 flex flex-col gap-4">

              {/* EMAIL SUPPORT */}

              <a
                href="mailto:info.buddy.companion@gmail.com"
                className="group flex min-w-0 items-start gap-2.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400 transition group-hover:bg-violet-500/20">
                  <Mail size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-300">
                    Email Support
                  </p>

                  <p className="mt-1 wrap-anywhere text-xs leading-5 text-slate-400 transition group-hover:text-violet-300">
                    info.buddy.companion@gmail.com
                  </p>
                </div>
              </a>

              {/* INSTAGRAM */}

              <a
                href="https://www.instagram.com/buddy.companions"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow Buddy on Instagram"
                className="group flex min-w-0 items-center gap-2.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pink-500/10 text-pink-400 transition group-hover:bg-pink-500/20">
                  <InstagramIcon size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-300">
                    Instagram
                  </p>

                  <p className="mt-1 wrap-anywhere text-xs text-slate-400 transition group-hover:text-pink-300">
                    @buddy.companions
                  </p>
                </div>

                <ArrowUpRight
                  size={14}
                  className="shrink-0 text-slate-500 transition group-hover:text-pink-400"
                />
              </a>

            </div>

          </div>

        </div>

        {/* ============================================ */}
        {/* SAFETY NOTICE */}
        {/* ============================================ */}

        <div className="mt-7 flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 sm:mt-9 sm:items-center">

          <ShieldCheck
            size={21}
            className="mt-0.5 shrink-0 text-emerald-400 sm:mt-0"
          />

          <p className="text-xs leading-6 text-slate-400">
            <span className="font-semibold text-slate-200">
              Adults 18+.
            </span>{" "}
            BuddyGFBF is a non-sexual companionship
            platform. Always respect consent, personal
            boundaries and applicable laws.
          </p>

        </div>

        {/* ============================================ */}
        {/* COPYRIGHT SECTION */}
        {/* ============================================ */}

        <div className="mt-5 flex flex-col items-center justify-between gap-4 border-t border-white/10 py-5 text-center sm:flex-row sm:text-left">

          <div>
            <p className="text-xs text-slate-400">
              © {currentYear} BuddyGFBF. All rights reserved.
            </p>

            <p className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-500 sm:justify-start">
              Made with

              <Heart
                size={12}
                fill="currentColor"
                className="text-rose-500"
              />

              in India.
            </p>
          </div>

          {/* BACK TO TOP */}

          <Link
            href="/#home"
            className="group inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            Back to Top

            <ArrowUp
              size={15}
              className="transition-transform group-hover:-translate-y-0.5"
            />
          </Link>

        </div>

      </div>
    </footer>
  );
}