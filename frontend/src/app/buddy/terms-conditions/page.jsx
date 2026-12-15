import React from "react";
import Link from "next/link";

import {
  ArrowLeft,
  FileText,
  ShieldCheck,
  UserRound,
  CreditCard,
  CalendarDays,
  UsersRound,
  LockKeyhole,
  PhoneCall,
  AlertTriangle,
  Scale,
  Mail,
  Ban,
  RefreshCw,
  CheckCircle2,
  TicketPercent,
  Globe,
} from "lucide-react";

export const metadata = {
  title: "Terms & Conditions | Buddy",
  description:
    "Read the terms and conditions governing the use of the Buddy companionship platform.",
};

const sections = [
  {
    id: "introduction",
    title: "Introduction",
    icon: FileText,
    paragraphs: [
      "Welcome to BuddyGFBF (referred to as Buddy, we, our or us). Buddy is a social companionship platform designed to help adults connect with companions, share experiences and build meaningful social connections.",
      "By accessing, registering on or using Buddy, you agree to these Terms and Conditions. If you do not agree with these terms, please discontinue using the platform.",
    ],
  },
  {
    id: "eligibility",
    title: "Eligibility & Age Requirements",
    icon: UserRound,
    points: [
      "You must be at least 18 years of age to register or use Buddy.",
      "You must provide accurate and complete personal information.",
      "You must be legally capable of entering into a binding agreement.",
      "You must not impersonate another person or create an account using false information.",
      "Buddy may restrict accounts that fail to meet eligibility or verification requirements.",
    ],
  },
  {
    id: "platform-services",
    title: "Nature of Our Services",
    icon: UsersRound,
    paragraphs: [
      "Buddy is strictly a non-sexual social companionship platform. It facilitates connections between customers and companions for lawful social activities.",
    ],
    points: [
      "Social outings and conversations.",
      "Coffee, dining and recreational activities.",
      "Exploring cities and attending social events.",
      "Audio and video communication through supported platform features.",
      "Buddy does not provide escort, sexual or illegal services.",
      "Using Buddy to arrange sexual or unlawful activities is strictly prohibited.",
    ],
  },
  {
    id: "account-registration",
    title: "Account Registration & Verification",
    icon: ShieldCheck,
    points: [
      "Users must provide valid registration information.",
      "Email verification, profile photographs and identity verification may be required.",
      "Users are responsible for maintaining the confidentiality of their login credentials.",
      "You must not share, sell or transfer your account to another person.",
      "You must promptly report suspected unauthorized access to your account.",
      "Buddy may suspend or restrict accounts where fraudulent or suspicious activity is identified.",
    ],
  },
  {
    id: "membership",
    title: "Membership & Subscription",
    icon: CreditCard,
    points: [
      "Certain platform features require an active membership or subscription.",
      "Subscription prices, validity periods, booking limits and included benefits are displayed before purchase.",
      "Users should review all membership details before completing payment.",
      "Subscription benefits are subject to the conditions of the selected plan.",
      "An active membership may be required to request bookings or become a companion.",
      "Subscription fees are separate from companion service charges unless expressly stated otherwise.",
      "Membership does not guarantee companion availability, bookings or earnings.",
    ],
  },
  {
    id: "payments",
    title: "Payments & Charges",
    icon: CreditCard,
    points: [
      "Payments must be made through the supported payment methods available on Buddy.",
      "All applicable charges will be displayed before payment confirmation.",
      "Payments may be processed through authorized third-party payment providers.",
      "A payment is considered successful after confirmation through the applicable payment system.",
      "Users should not share OTPs, card PINs, passwords or other sensitive payment credentials.",
      "For failed payments, duplicate charges or payment-related concerns, contact Buddy support.",
    ],
  },
  {
    id: "coupons",
    title: "Coupons & Promotional Offers",
    icon: TicketPercent,
    points: [
      "Coupon codes are subject to their applicable eligibility requirements.",
      "Coupons may have expiration dates, usage limits and minimum purchase requirements.",
      "Certain offers may be restricted to specific subscription plans or eligible users.",
      "The final applicable discount will be displayed before payment.",
      "Coupons cannot be exchanged for cash.",
      "Fraudulent use or manipulation of promotional offers is prohibited.",
      "Buddy may modify or discontinue future promotional offers, subject to applicable law.",
    ],
  },
  {
    id: "bookings",
    title: "Companion Bookings",
    icon: CalendarDays,
    points: [
      "Booking requests are subject to companion availability and acceptance.",
      "Submitting a booking request does not guarantee confirmation.",
      "Users must provide accurate booking dates, times, durations and meeting locations.",
      "Both parties must respect the agreed booking arrangements and personal boundaries.",
      "Meetup verification codes must only be used for their intended purpose.",
      "Users must not misuse booking verification or falsely confirm a meetup.",
      "Booking changes and cancellations are subject to the applicable booking conditions.",
    ],
  },
  {
    id: "companion-terms",
    title: "Terms for Companions",
    icon: UsersRound,
    points: [
      "Companions must provide truthful profile information and genuine photographs.",
      "Companion profiles may require verification and approval before becoming publicly available.",
      "Companions must maintain professional and respectful behavior.",
      "Companions must clearly communicate their availability and applicable service charges.",
      "Companions may decline activities that are unsafe, inappropriate or outside agreed boundaries.",
      "Earnings depend on actual bookings, availability and applicable payment arrangements.",
      "Buddy does not guarantee a minimum income or a fixed number of bookings.",
    ],
  },
  {
    id: "cancellation-refund",
    title: "Cancellation & Refunds",
    icon: RefreshCw,
    paragraphs: [
      "Cancellation and refund eligibility depend on the applicable purchase or booking conditions, payment status and applicable consumer protection laws.",
    ],
    points: [
      "Users should review the applicable cancellation conditions before making a purchase or booking.",
      "Submitting a cancellation request does not automatically confirm refund eligibility.",
      "Failed payments and duplicate charges may require payment verification.",
      "Refund processing times may depend on the payment provider and financial institution.",
      "Users may contact Buddy support with their transaction or booking details for assistance.",
      "Nothing in these terms limits any mandatory refund or consumer rights provided by applicable law.",
    ],
  },
  {
    id: "communication",
    title: "Audio & Video Communication",
    icon: PhoneCall,
    points: [
      "Calling features must only be used for lawful and respectful communication.",
      "Harassment, threats, abusive language and inappropriate content are prohibited.",
      "Users must not record or distribute another person's private communications without required consent.",
      "Users may end a call whenever they feel uncomfortable.",
      "Call availability may depend on booking eligibility, internet connectivity and device permissions.",
      "Buddy does not guarantee uninterrupted audio or video communication.",
    ],
  },
  {
    id: "prohibited-activities",
    title: "Prohibited Activities",
    icon: Ban,
    paragraphs: [
      "Users must not engage in activities that compromise the safety, privacy or integrity of the Buddy platform.",
    ],
    points: [
      "Sexual solicitation or arranging escort services.",
      "Harassment, stalking, discrimination or threatening behavior.",
      "Fraud, impersonation or misleading profile information.",
      "Sharing another person's private information without authorization.",
      "Uploading unlawful, offensive or exploitative content.",
      "Misusing payment systems, coupon codes or booking verification.",
      "Attempting unauthorized access to accounts or platform systems.",
      "Using Buddy for any activity prohibited by applicable law.",
    ],
  },
  {
    id: "safety",
    title: "User Safety & Responsibilities",
    icon: ShieldCheck,
    points: [
      "Users are encouraged to arrange meetings in safe and public locations.",
      "Always respect personal boundaries and obtain consent.",
      "Users may refuse or discontinue any interaction that makes them uncomfortable.",
      "Avoid sharing sensitive financial or personal information with other users.",
      "Report suspicious profiles, harassment or inappropriate behavior to Buddy support.",
      "Profile verification does not guarantee the conduct, intentions or safety of another user.",
      "In an emergency, contact the appropriate local emergency services.",
    ],
  },
  {
    id: "privacy",
    title: "Privacy & Personal Information",
    icon: LockKeyhole,
    paragraphs: [
      "Buddy may process personal information necessary for account registration, verification, bookings, communication, payments and platform security.",
      "Personal information must be handled in accordance with applicable privacy and data protection requirements.",
    ],
    points: [
      "Users should provide accurate and relevant information.",
      "Users must respect the privacy of other customers and companions.",
      "Location, camera, microphone and notification features may require device permissions.",
      "Users can manage supported device permissions through their browser or device settings.",
      "Privacy-related requests may be submitted through our support email.",
    ],
  },
  {
    id: "intellectual-property",
    title: "Intellectual Property",
    icon: FileText,
    points: [
      "Buddy branding, logos, website design and original platform content are protected by applicable intellectual property laws.",
      "Users must not reproduce, distribute or commercially exploit protected content without authorization.",
      "Users must have the necessary rights and permissions for photographs and content they upload.",
      "Users grant Buddy permission to display and process submitted content as necessary to provide the requested platform services.",
    ],
  },
  {
    id: "account-suspension",
    title: "Account Suspension & Termination",
    icon: Ban,
    points: [
      "Buddy may restrict or suspend accounts that violate these terms.",
      "Fraudulent, abusive or unlawful activity may result in account restrictions or termination.",
      "Users may contact support regarding account restrictions or account closure.",
      "Account termination does not remove outstanding lawful obligations.",
      "Applicable consumer rights and legal remedies remain unaffected.",
    ],
  },
  {
    id: "liability",
    title: "Platform Availability & Liability",
    icon: AlertTriangle,
    paragraphs: [
      "Buddy facilitates social connections between users and companions. Users remain responsible for their own decisions, conduct and interactions.",
    ],
    points: [
      "Companion availability and booking acceptance are not guaranteed.",
      "Platform features may experience temporary interruptions due to maintenance, technical issues or network conditions.",
      "Buddy cannot guarantee the accuracy of every statement made by other users.",
      "Any limitation of liability applies only to the extent permitted by applicable law.",
      "Nothing in these terms excludes liability or legal obligations that cannot lawfully be excluded.",
    ],
  },
  {
    id: "changes",
    title: "Changes to These Terms",
    icon: RefreshCw,
    paragraphs: [
      "Buddy may update these Terms and Conditions to reflect changes in platform features, operational requirements or applicable laws.",
      "Material changes will be communicated as required by applicable law. Users are encouraged to review this page periodically.",
    ],
  },
  {
    id: "governing-law",
    title: "Governing Law & Disputes",
    icon: Scale,
    paragraphs: [
      "These Terms and Conditions are governed by the applicable laws of India.",
      "Users are encouraged to contact Buddy support to resolve concerns before pursuing formal dispute resolution.",
      "Nothing in these terms restricts a user's right to approach a competent court, consumer commission or other authorized authority under applicable law.",
    ],
  },
];

export default function TermsAndConditionsPage() {
  return (
    <main className="min-h-screen bg-slate-50">

      {/* ============================================ */}
      {/* HERO SECTION */}
      {/* ============================================ */}

      <section className="relative overflow-hidden border-b border-slate-200 bg-linear-to-br from-blue-50 via-white to-violet-50">

        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-200/40 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:border-violet-200 hover:text-violet-600"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>

          <div className="mt-8 flex flex-col items-center text-center">

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-violet-200 sm:h-20 sm:w-20">

              <FileText
                size={34}
                strokeWidth={1.8}
              />

            </div>

            <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-4 py-1.5 text-xs font-semibold text-violet-700">
              <ShieldCheck size={15} />
              Buddy Legal Information
            </span>

            <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Terms & Conditions
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Please read these terms carefully before
              creating an account, purchasing a membership
              or using the Buddy platform.
            </p>

          </div>

        </div>

      </section>

      {/* ============================================ */}
      {/* MAIN CONTENT */}
      {/* ============================================ */}

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">

        <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">

          {/* ============================================ */}
          {/* DESKTOP TABLE OF CONTENTS */}
          {/* ============================================ */}

          <aside className="sticky top-24 hidden max-h-[calc(100dvh-120px)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 lg:block">

            <div className="flex items-center gap-2">

              <FileText
                size={19}
                className="text-violet-600"
              />

              <h2 className="text-sm font-bold text-slate-900">
                Table of Contents
              </h2>

            </div>

            <nav
              aria-label="Terms table of contents"
              className="mt-5 space-y-1"
            >

              {sections.map((section, index) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="flex items-start gap-2 rounded-lg px-2.5 py-2.5 text-xs leading-5 text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
                >

                  <span className="shrink-0 font-semibold text-slate-400">
                    {String(index + 1).padStart(2, "0")}.
                  </span>

                  <span>{section.title}</span>

                </a>
              ))}

            </nav>

          </aside>

          {/* ============================================ */}
          {/* TERMS CONTENT */}
          {/* ============================================ */}

          <div className="min-w-0 space-y-5">

            {/* IMPORTANT NOTICE */}

            <div className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 sm:p-5">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">

                <ShieldCheck size={23} />

              </div>

              <div className="min-w-0">

                <h2 className="text-sm font-bold text-violet-900 sm:text-base">
                  Important Information
                </h2>

                <p className="mt-1.5 text-xs leading-6 text-violet-800 sm:text-sm">
                  Buddy is exclusively for adults aged 18
                  and above. Our platform promotes safe,
                  respectful and strictly non-sexual social
                  companionship.
                </p>

              </div>

            </div>

            {/* ============================================ */}
            {/* MOBILE TABLE OF CONTENTS */}
            {/* ============================================ */}

            <details className="group rounded-2xl border border-slate-200 bg-white lg:hidden">

              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">

                <div className="flex items-center gap-2">

                  <FileText
                    size={19}
                    className="text-violet-600"
                  />

                  <span className="text-sm font-bold text-slate-900">
                    Table of Contents
                  </span>

                </div>

                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="shrink-0 text-slate-500 transition-transform group-open:rotate-180"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>

              </summary>

              <nav
                aria-label="Mobile terms table of contents"
                className="max-h-80 space-y-1 overflow-y-auto border-t border-slate-100 p-3"
              >

                {sections.map((section, index) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="flex items-start gap-2 rounded-lg px-3 py-3 text-sm text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
                  >

                    <span className="shrink-0 text-xs font-semibold text-violet-600">
                      {String(index + 1).padStart(2, "0")}.
                    </span>

                    <span>{section.title}</span>

                  </a>
                ))}

              </nav>

            </details>

            {/* ============================================ */}
            {/* TERMS SECTIONS */}
            {/* ============================================ */}

            <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white sm:rounded-3xl">

              {sections.map((section, index) => {
                const Icon = section.icon;

                return (
                  <section
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-24 border-b border-slate-100 p-4 last:border-b-0 sm:p-6 lg:p-8"
                  >

                    {/* SECTION HEADING */}

                    <div className="flex items-start gap-3 sm:items-center sm:gap-4">

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 sm:h-12 sm:w-12">

                        <Icon
                          size={22}
                          strokeWidth={1.8}
                        />

                      </div>

                      <div className="min-w-0">

                        <span className="text-[10px] font-bold uppercase tracking-wider text-violet-500">
                          Section {String(index + 1).padStart(2, "0")}
                        </span>

                        <h2 className="mt-0.5 text-base font-bold leading-snug text-slate-900 sm:text-lg lg:text-xl">
                          {section.title}
                        </h2>

                      </div>

                    </div>

                    {/* SECTION PARAGRAPHS */}

                    {section.paragraphs && (
                      <div className="mt-4 space-y-3">

                        {section.paragraphs.map(
                          (paragraph, paragraphIndex) => (
                            <p
                              key={paragraphIndex}
                              className="text-sm leading-7 text-slate-600"
                            >
                              {paragraph}
                            </p>
                          )
                        )}

                      </div>
                    )}

                    {/* SECTION POINTS */}

                    {section.points && (
                      <ul className="mt-4 space-y-3">

                        {section.points.map(
                          (point, pointIndex) => (
                            <li
                              key={pointIndex}
                              className="flex items-start gap-3"
                            >

                              <CheckCircle2
                                size={16}
                                strokeWidth={1.8}
                                className="mt-1 shrink-0 text-violet-500"
                              />

                              <span className="min-w-0 text-sm leading-6 text-slate-600">
                                {point}
                              </span>

                            </li>
                          )
                        )}

                      </ul>
                    )}

                  </section>
                );
              })}

            </article>

            {/* ============================================ */}
            {/* CONTACT SECTION */}
            {/* ============================================ */}

            <section
              id="contact-support"
              className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
            >

              <div className="flex items-start gap-3">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">

                  <Mail size={24} />

                </div>

                <div className="min-w-0">

                  <h2 className="text-lg font-bold text-slate-900">
                    Questions About These Terms?
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    If you have questions, complaints or
                    concerns regarding these terms, please
                    contact the Buddy support team.
                  </p>

                </div>

              </div>

              {/* EMAIL SUPPORT */}

              <a
                href="mailto:info.buddy.companion@gmail.com"
                className="mt-5 flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-violet-200 hover:bg-violet-50"
              >

                <Mail
                  size={21}
                  className="shrink-0 text-violet-600"
                />

                <div className="min-w-0 flex-1">

                  <p className="text-xs font-semibold text-slate-500">
                    Email Support
                  </p>

                  <p className="mt-1 wrap-anywhere text-xs font-semibold text-violet-700 sm:text-sm">
                    info.buddy.companion@gmail.com
                  </p>

                </div>

              </a>

              {/* INSTAGRAM */}

              <a
                href="https://www.instagram.com/buddy.companions"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-pink-200 hover:bg-pink-50"
              >

                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="shrink-0 text-pink-600"
                >
                  <rect
                    x="2"
                    y="2"
                    width="20"
                    height="20"
                    rx="5"
                  />

                  <circle cx="12" cy="12" r="4" />

                  <circle
                    cx="17.5"
                    cy="6.5"
                    r="1"
                    fill="currentColor"
                    stroke="none"
                  />
                </svg>

                <div className="min-w-0 flex-1">

                  <p className="text-xs font-semibold text-slate-500">
                    Instagram
                  </p>

                  <p className="mt-1 wrap-anywhere text-sm font-semibold text-pink-600">
                    @buddy.companions
                  </p>

                </div>

              </a>

              <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">

                <Globe
                  size={16}
                  className="shrink-0 text-slate-400"
                />

                Operating in India

              </div>

            </section>

            {/* ============================================ */}
            {/* BOTTOM NOTICE */}
            {/* ============================================ */}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center">

              <ShieldCheck
                size={30}
                className="mx-auto text-emerald-500"
              />

              <h3 className="mt-3 text-sm font-bold text-slate-900">
                Respect. Safety. Meaningful Connections.
              </h3>

              <p className="mx-auto mt-2 max-w-lg text-xs leading-6 text-slate-500">
                By using Buddy, you agree to follow the
                applicable terms and help maintain a safe
                and respectful environment for everyone.
              </p>

              <Link
                href="/"
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
              >
                <ArrowLeft size={16} />
                Return to Home
              </Link>

            </div>

          </div>

        </div>

      </div>

    </main>
  );
}