
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  UserRound,
  Menu,
  X,
  Heart,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { AuroraText } from "../ui/aurora-text";
import Image from "next/image";

const navigation = [
  { label: "Home", href: "/buddy" },
  // { label: "Explore", href: "/companions" },
  { label: "Bookings", href: "/buddy/booking" },
  { label: "Connect", href: "/buddy/connect" },
  { label: "Profile", href: "/buddy/profile" },
];

export default function BuddyHeader() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const { user } = useAuth();
  const profilePhoto = user?.profilePhoto;
  const userName = user?.name || "Buddy";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/70 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex h-17 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* Mobile Header */}
        <div className="flex w-full items-center justify-between md:hidden">
          <Link href="/buddy" className="flex min-w-0 items-center gap-1">
            <div className="-ml-4 -translate-y-1 flex h-14 w-14 shrink-0 items-center justify-center">
              <Image
                src="/logo.png"
                alt="Buddy Logo"
                width={56}
                height={56}
                priority
                className="h-full w-full object-contain"
              />
            </div>

            <span className="truncate text-xl font-bold tracking-tight text-slate-900">
              <AuroraText>{userName}</AuroraText>
            </span>
          </Link>

          <Link
            href="/buddy/profile"
            aria-label="My profile"
            className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
          >
            {profilePhoto ? (
              <img
                src={profilePhoto}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound size={21} />
            )}
          </Link>
        </div>

        {/* Desktop Header */}
        <div className="hidden w-full items-center justify-between md:flex">
          <Link href="/buddy" className="flex items-center gap-1">
            <div className="-ml-5 -translate-y-1 flex h-16 w-16 shrink-0 items-center justify-center">
              <Image
                src="/logo.png"
                alt="Buddy Logo"
                width={64}
                height={64}
                priority
                className="h-full w-full object-contain"
              />
            </div>

            <span className="text-2xl font-bold tracking-tight text-slate-900">
              <AuroraText>{userName}</AuroraText>
            </span>
          </Link>

          <nav className="flex items-center gap-2">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <Link
            href="/buddy/profile"
            aria-label="My profile"
            className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-blue-200 hover:text-blue-600"
          >
            {profilePhoto ? (
              <img
                src={profilePhoto}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound size={20} />
            )}
          </Link>
        </div>
      </div>

      {/* Optional Mobile Menu */}
      {menuOpen && (
        <div className="absolute left-0 top-full w-full border-t border-slate-100 bg-white p-4 shadow-lg md:hidden">
          <nav className="flex flex-col gap-1">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-4 py-3 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-600"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
