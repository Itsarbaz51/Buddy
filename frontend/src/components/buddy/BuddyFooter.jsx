
import Link from "next/link";
import {
  Heart,
  ShieldCheck,
  Instagram,
  Mail,
} from "lucide-react";

export default function BuddyFooter() {
  return (
    <footer className="hidden border-t border-slate-200 bg-white md:block">
      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">

        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">

          {/* Brand */}
          <div>
            <Link href="/buddy" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 font-bold text-white">
                B
              </div>

              <span className="text-xl font-bold text-slate-900">
                Buddy
              </span>
            </Link>

            <p className="mt-2 max-w-sm text-sm text-slate-500">
              Find your perfect companion for meaningful moments,
              everyday activities and memorable experiences.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-wrap items-center gap-5 text-sm text-slate-500">
            <Link
              href="/buddy/terms-conditions"
              className="transition hover:text-blue-600"
            >
              Terms & Conditions
            </Link>

            <Link
              href="/buddy/privacy-policy"
              className="transition hover:text-blue-600"
            >
              Privacy Policy
            </Link>

            {/* <Link
              href="/contact"
              className="transition hover:text-blue-600"
            >
              Contact Us
            </Link> */}
          </div>
        </div>

        <div className="mt-7 flex flex-col justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">

          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} Buddy. All rights reserved.
          </p>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={15} className="text-blue-600" />
            Safe, respectful and non-sexual companionship.
          </div>
        </div>
      </div>
    </footer>
  );
}
