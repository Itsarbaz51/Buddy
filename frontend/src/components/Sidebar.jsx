
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  UserRound,
  CalendarDays,
  Clock,
  Heart,
  Settings,
  LogOut,
  X,
  ShieldCheck,
  ChevronRight,
  Menu,
} from "lucide-react";

import { useLogout } from "@/hooks/useAuth";

const navigation = [
  {
    title: "MAIN MENU",
    items: [
      {
        name: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        name: "User Verification",
        href: "/dashboard/user-verification",
        icon: CalendarDays,
      },
      {
        name: "Companions Verification",
        href: "/dashboard/companions-verification",
        icon: Heart,
      },
      {
        name: "Customers",
        href: "/dashboard/customers",
        icon: Heart,
      },
      {
        name: "Companions",
        href: "/dashboard/companions",
        icon: Heart,
      },
      {
        name: "Plans",
        href: "/dashboard/plans",
        icon: Heart,
      },
      {
        name: "Coupons",
        href: "/dashboard/coupons",
        icon: Heart,
      },
      {
        name: "Registration Payments",
        href: "/dashboard/registration-payments",
        icon: Heart,
      },
      {
        name: "Subscription Payments",
        href: "/dashboard/subscription-payments",
        icon: Heart,
      },
    ],
  },
  {
    title: "MY ACCOUNT",
    items: [
      {
        name: "My Profile",
        href: "/dashboard/profile",
        icon: UserRound,
      },
      {
        name: "Companion Profile",
        href: "/dashboard/companion-profile",
        icon: ShieldCheck,
      },
      {
        name: "Availability",
        href: "/dashboard/availability",
        icon: Clock,
      },
      {
        name: "Settings",
        href: "/dashboard/settings",
        icon: Settings,
      },
    ],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  const pathname = usePathname();
  const router = useRouter();

  const { mutateAsync: logout, isPending: isLoggingOut } = useLogout();

  const [logoutError, setLogoutError] = useState("");

  const isActive = (href) => {
    if (href === "/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    setLogoutError("");

    try {
      await logout();
      onClose?.();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error.response?.data?.message || "Unable to logout. Please try again."
      );
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-60 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          isOpen
            ? "visible opacity-100"
            : "invisible opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <aside
        id="dashboard-sidebar"
        aria-label="Dashboard navigation"
        aria-hidden={!isOpen && typeof window !== "undefined" && window.innerWidth < 1024}
        className={`fixed inset-y-0 left-0 z-70 flex w-70 flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-300 ease-in-out lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0 lg:shadow-none ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex h-18 shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-violet-600 text-white shadow-md shadow-blue-200">
              <Heart size={21} fill="white" />
            </div>

            <div>
              <p className="text-lg font-extrabold tracking-tight text-slate-900">
                Buddy
              </p>
              <p className="text-[9px] font-semibold tracking-widest text-slate-400">
                USER DASHBOARD
              </p>
            </div>
          </Link>

          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Profile */}
        <div className="mx-4 mt-6 rounded-2xl border border-blue-100 bg-linear-to-br from-blue-50 to-violet-50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blue-600 to-violet-600 text-white">
              <UserRound size={21} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                My Account
              </p>
              <p className="text-xs text-slate-500">
                Customer Account
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/profile"
            onClick={onClose}
            className="mt-4 flex items-center justify-between text-xs font-bold text-blue-600 hover:text-violet-600"
          >
            View Profile
            <ChevronRight size={15} />
          </Link>
        </div>

        {/* Navigation */}
        <nav className="mt-7 flex-1 space-y-7 overflow-y-auto px-4 pb-5">
          {navigation.map((group) => (
            <div key={group.title}>
              <p className="mb-3 px-3 text-[10px] font-extrabold tracking-[0.15em] text-slate-400">
                {group.title}
              </p>

              <div className="space-y-1.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200 ${
                        active
                          ? "bg-linear-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-200"
                          : "text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                      }`}
                    >
                      <Icon
                        size={19}
                        className={`shrink-0 ${
                          active
                            ? "text-white"
                            : "text-slate-400 group-hover:text-blue-600"
                        }`}
                      />

                      <span className="flex-1">{item.name}</span>

                      {active && (
                        <ChevronRight size={16} className="text-white/80" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom */}
        <div className="shrink-0 border-t border-slate-100 p-4">
          {logoutError && (
            <p className="mb-3 rounded-lg bg-red-50 p-2 text-xs text-red-600">
              {logoutError}
            </p>
          )}

          <div className="mb-4 flex items-center gap-2 rounded-xl bg-green-50 p-3">
            <ShieldCheck size={19} className="shrink-0 text-green-600" />
            <div>
              <p className="text-xs font-bold text-green-700">
                Safe Community
              </p>
              <p className="text-[10px] text-green-600">
                Respect and privacy first
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50 disabled:opacity-60"
          >
            <LogOut size={19} />
            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>
    </>
  );
}
