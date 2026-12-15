import React from "react";
import Link from "next/link";

import {
  ArrowLeft,
  ArrowUpRight,
  ShieldCheck,
  LockKeyhole,
  UserRound,
  Database,
  MapPin,
  Camera,
  CreditCard,
  PhoneCall,
  Bell,
  Cookie,
  UsersRound,
  Eye,
  Trash2,
  Clock,
  Globe,
  Mail,
  FileText,
  CheckCircle2,
  RefreshCw,
  ChevronDown,
} from "lucide-react";

// ============================================
// SEO METADATA
// ============================================

export const metadata = {
  title: "Privacy Policy | Buddy",
  description:
    "Learn how Buddy collects, uses, protects and manages your personal information when you use our companionship platform.",
};

// ============================================
// PRIVACY POLICY SECTIONS
// ============================================

const sections = [
  {
    id: "introduction",
    title: "Introduction",
    icon: FileText,
    paragraphs: [
      "Welcome to BuddyGFBF, referred to in this Privacy Policy as Buddy, we, our or us.",
      "Buddy is a non-sexual social companionship platform exclusively designed for adults aged 18 years and above.",
      "This Privacy Policy explains how personal information may be collected, used, stored, shared and protected when you access our website, create an account or use our services.",
    ],
  },

  {
    id: "information-we-collect",
    title: "Information We Collect",
    icon: Database,
    paragraphs: [
      "We collect information necessary to provide, manage and improve the Buddy platform.",
    ],
    points: [
      "First name and last name.",
      "Email address and mobile number.",
      "Date of birth and gender.",
      "State, city and geographical location.",
      "Profile photographs and gallery images.",
      "Verification selfies and account verification information.",
      "Account credentials and authentication information.",
      "Companion profile details, preferences and availability.",
      "Booking information and meetup details.",
      "Subscription, coupon and transaction information.",
      "Device, browser, IP address and technical information where collected.",
    ],
  },

  {
    id: "information-usage",
    title: "How We Use Your Information",
    icon: UserRound,
    points: [
      "To create and manage your Buddy account.",
      "To verify your email address, age and account information.",
      "To facilitate connections between customers and companions.",
      "To display approved companion profiles.",
      "To manage bookings, memberships and subscriptions.",
      "To process payments and applicable promotional offers.",
      "To enable audio and video communication.",
      "To send booking updates, account alerts and notifications.",
      "To detect fraud, misuse and unauthorized activities.",
      "To provide customer support and resolve complaints.",
      "To maintain platform security and comply with applicable legal obligations.",
    ],
  },

  {
    id: "location-information",
    title: "Location Information",
    icon: MapPin,
    paragraphs: [
      "Buddy may request access to your geographical location to support location-based companionship services and booking features.",
    ],
    points: [
      "Your state and city may be collected during registration.",
      "GPS coordinates may be collected when you grant location permission.",
      "Location information may be used to support relevant companion discovery and booking arrangements.",
      "Meeting locations may be shared with the relevant booking participants.",
      "You can manage location permissions through your browser or device settings.",
      "Disabling location access may affect certain platform features.",
    ],
  },

  {
    id: "photos-and-verification",
    title: "Profile Photos & Identity Verification",
    icon: Camera,
    paragraphs: [
      "Buddy may require profile photographs, gallery photographs and a verification selfie during account registration or companion verification.",
    ],
    points: [
      "Profile photographs may be displayed to other users according to platform functionality.",
      "Approved companion gallery images may be visible to users browsing companion profiles.",
      "Verification selfies are collected for account verification and platform safety purposes.",
      "Verification information should only be accessed by authorized personnel and service providers where necessary.",
      "Users must upload genuine photographs and content they have permission to use.",
      "Users must not copy, misuse or distribute another person's photographs without authorization.",
    ],
  },

  {
    id: "profile-visibility",
    title: "Profile Visibility",
    icon: Eye,
    paragraphs: [
      "Certain profile information may be visible to other users to facilitate meaningful connections and companion bookings.",
    ],
    points: [
      "Your display name and profile photograph may be visible to other users.",
      "Approved companion profiles may display descriptions, interests, gallery images, availability and service charges.",
      "Relevant booking information may be shared between booking participants.",
      "Users should avoid including confidential financial or personal information in publicly visible profile descriptions.",
      "Information visibility depends on the relevant platform features and account permissions.",
    ],
  },

  {
    id: "payments-and-subscriptions",
    title: "Payments & Subscription Information",
    icon: CreditCard,
    paragraphs: [
      "Buddy may use third-party payment service providers to process membership purchases and other supported transactions.",
    ],
    points: [
      "Transaction identifiers, payment amounts and payment status may be retained.",
      "Subscription plan details, validity periods and purchase history may be stored.",
      "Coupon codes and promotional offer usage may be recorded.",
      "Payment providers may process financial information according to their own privacy policies.",
      "Users should enter payment credentials only through the authorized payment interface.",
      "Never share card PINs, banking passwords or payment OTPs with other users or support representatives.",
    ],
  },

  {
    id: "bookings-and-meetups",
    title: "Bookings & Meetup Information",
    icon: UsersRound,
    points: [
      "Buddy may collect booking dates, times and requested durations.",
      "Meeting locations and booking notes may be stored.",
      "Booking acceptance, cancellation and completion status may be recorded.",
      "Meetup verification codes may be generated to support booking verification.",
      "Relevant booking information may be shared with the customer and assigned companion.",
      "Booking records may be retained for customer support, security and dispute resolution.",
    ],
  },

  {
    id: "audio-video-calls",
    title: "Audio & Video Calls",
    icon: PhoneCall,
    paragraphs: [
      "Buddy provides supported audio and video communication features between eligible users.",
    ],
    points: [
      "Camera and microphone access may be required for calling features.",
      "Call identifiers, participant details, call type, duration and call status may be processed.",
      "Technical connection information may be processed to establish and maintain calls.",
      "Users must not record, distribute or misuse another person's private communications without the required consent.",
      "Users can manage camera and microphone permissions through their device or browser settings.",
      "Users may discontinue a call at any time.",
    ],
  },

  {
    id: "notifications",
    title: "Push Notifications & Communications",
    icon: Bell,
    points: [
      "Buddy may send account verification emails and security alerts.",
      "Booking confirmations, cancellations and updates may be communicated.",
      "Push notifications may be used for incoming audio and video calls.",
      "Notification subscription identifiers may be stored to deliver supported notifications.",
      "You can disable push notifications through supported browser or device settings.",
      "Essential account, transaction and security communications may still be sent when necessary.",
    ],
  },

  {
    id: "cookies",
    title: "Cookies & Browser Storage",
    icon: Cookie,
    paragraphs: [
      "Buddy may use cookies and browser storage to support authentication, security and platform functionality.",
    ],
    points: [
      "Authentication cookies may help maintain secure login sessions.",
      "Browser storage may support website preferences and functionality.",
      "Service workers may support Progressive Web App features and push notifications.",
      "Technical information may be used to diagnose errors and improve reliability.",
      "Users can manage cookies and stored website data through browser settings.",
      "Disabling essential cookies may prevent certain account features from functioning correctly.",
    ],
  },

  {
    id: "information-sharing",
    title: "How We Share Information",
    icon: UsersRound,
    paragraphs: [
      "Personal information may be shared where necessary to provide platform services, maintain security or comply with legal obligations.",
    ],
    points: [
      "With relevant customers and companions for supported profile and booking features.",
      "With payment processing service providers.",
      "With authorized hosting, image storage and infrastructure providers.",
      "With email delivery and notification service providers.",
      "With authorized personnel responsible for verification and customer support.",
      "With competent government authorities where disclosure is legally required.",
      "Where necessary to investigate fraud, security incidents or unlawful activities.",
    ],
  },

  {
    id: "data-security",
    title: "Data Security",
    icon: ShieldCheck,
    paragraphs: [
      "Buddy aims to implement reasonable technical and organizational safeguards to protect personal information against unauthorized access, misuse, alteration or disclosure.",
    ],
    points: [
      "Account authentication and access controls.",
      "Secure handling of account credentials.",
      "Restricted access to sensitive account information.",
      "Account verification and fraud prevention measures.",
      "Security monitoring and incident response where applicable.",
      "Users are responsible for protecting their account credentials.",
      "No online platform or electronic storage system can guarantee absolute security.",
    ],
  },

  {
    id: "data-retention",
    title: "Data Retention",
    icon: Clock,
    paragraphs: [
      "Personal information may be retained for as long as reasonably necessary to provide services, maintain account functionality and fulfill applicable legal obligations.",
    ],
    points: [
      "Account information may be retained while your account remains active.",
      "Transaction and booking records may be retained for accounting, legal and dispute resolution purposes.",
      "Certain security records may be retained to prevent fraud and misuse.",
      "Information may be deleted or anonymized when it is no longer required, subject to applicable legal obligations.",
    ],
  },

  {
    id: "privacy-rights",
    title: "Your Privacy Rights",
    icon: LockKeyhole,
    paragraphs: [
      "Subject to applicable data protection laws, users may have rights regarding their personal information.",
    ],
    points: [
      "Request access to information about your personal data.",
      "Request correction or updating of inaccurate information.",
      "Request deletion of eligible personal information.",
      "Withdraw consent where processing is based on consent.",
      "Manage optional device and browser permissions.",
      "Raise privacy-related concerns or complaints.",
      "Exercise other rights available under applicable law.",
    ],
  },

  {
    id: "account-deletion",
    title: "Account Deletion",
    icon: Trash2,
    paragraphs: [
      "Users may contact Buddy support to request account closure or deletion of eligible personal information.",
    ],
    points: [
      "Send your request using your registered email address.",
      "Provide sufficient information to help identify your account.",
      "Identity verification may be required before processing a deletion request.",
      "Certain information may need to be retained for legal, financial, security or dispute resolution purposes.",
      "Account deletion may result in loss of access to platform services and account history.",
      "Deletion requests will be handled in accordance with applicable legal requirements.",
    ],
  },

  {
    id: "third-party-services",
    title: "Third-Party Services",
    icon: Globe,
    paragraphs: [
      "Buddy may rely on third-party services to provide payment processing, image storage, website hosting, email delivery and communication functionality.",
      "Third-party websites and services may have their own privacy policies and terms. Users are encouraged to review those policies when interacting with external services.",
    ],
  },

  {
    id: "age-restrictions",
    title: "Children's Privacy & Age Restrictions",
    icon: ShieldCheck,
    paragraphs: [
      "Buddy is exclusively intended for adults aged 18 years and above. Individuals under the age of 18 are not permitted to create an account or use the platform.",
    ],
    points: [
      "Buddy does not knowingly collect personal information from children for platform registration.",
      "Accounts identified as belonging to underage individuals may be restricted or removed.",
      "If you believe an underage individual has registered, please contact Buddy support.",
    ],
  },

  {
    id: "legal-compliance",
    title: "Legal Compliance",
    icon: FileText,
    paragraphs: [
      "Buddy aims to handle personal information in accordance with applicable laws and data protection requirements in India, including applicable provisions of the Digital Personal Data Protection Act, 2023, and other relevant legal requirements as they apply.",
      "Users may raise privacy-related grievances through the contact information provided in this Privacy Policy.",
    ],
  },

  {
    id: "policy-updates",
    title: "Changes to This Privacy Policy",
    icon: RefreshCw,
    paragraphs: [
      "This Privacy Policy may be updated to reflect changes in platform features, operational practices or applicable legal requirements.",
      "Material changes will be communicated where required by applicable law.",
      "Users are encouraged to review this Privacy Policy periodically.",
    ],
  },
];

// ============================================
// PRIVACY POLICY PAGE
// ============================================

export default function PrivacyPolicyPage() {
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

              <LockKeyhole
                size={34}
                strokeWidth={1.8}
              />

            </div>

            <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-4 py-1.5 text-xs font-semibold text-violet-700">

              <ShieldCheck size={15} />

              Your Privacy Matters

            </span>

            <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Privacy Policy
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Understand how Buddy collects, uses and
              protects your personal information while
              helping you build meaningful connections.
            </p>

          </div>

        </div>

      </section>

      {/* ============================================ */}
      {/* PRIVACY HIGHLIGHTS */}
      {/* ============================================ */}

      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">

          {[
            {
              icon: ShieldCheck,
              title: "Data Protection",
              description: "Responsible data handling",
              color: "bg-emerald-50 text-emerald-600",
            },
            {
              icon: LockKeyhole,
              title: "Account Security",
              description: "Secure account access",
              color: "bg-blue-50 text-blue-600",
            },
            {
              icon: Eye,
              title: "Transparency",
              description: "Clear privacy information",
              color: "bg-violet-50 text-violet-600",
            },
            {
              icon: UserRound,
              title: "Your Rights",
              description: "Manage personal information",
              color: "bg-pink-50 text-pink-600",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 sm:p-5"
              >

                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${item.color}`}
                >
                  <Icon size={23} />
                </div>

                <h2 className="mt-3 text-xs font-bold text-slate-900 sm:text-sm">
                  {item.title}
                </h2>

                <p className="mt-1 text-[11px] leading-5 text-slate-500 sm:text-xs">
                  {item.description}
                </p>

              </div>
            );
          })}

        </div>

      </section>

      {/* ============================================ */}
      {/* MAIN CONTENT */}
      {/* ============================================ */}

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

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
              aria-label="Privacy policy table of contents"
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

              <a
                href="#privacy-contact"
                className="flex items-center gap-2 rounded-lg px-2.5 py-3 text-xs font-semibold text-violet-600 transition hover:bg-violet-50"
              >
                <Mail size={15} />
                Contact & Grievances
              </a>

            </nav>

          </aside>

          {/* ============================================ */}
          {/* PRIVACY CONTENT */}
          {/* ============================================ */}

          <div className="min-w-0 space-y-5">

            {/* IMPORTANT NOTICE */}

            <div className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 sm:p-5">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">

                <ShieldCheck size={23} />

              </div>

              <div className="min-w-0">

                <h2 className="text-sm font-bold text-violet-900 sm:text-base">
                  Your Privacy Is Important to Us
                </h2>

                <p className="mt-1.5 text-xs leading-6 text-violet-800 sm:text-sm">
                  Buddy aims to provide a respectful and
                  secure environment for adults aged 18
                  and above. Please review this policy
                  to understand how your personal
                  information is handled.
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

                <ChevronDown
                  size={19}
                  className="shrink-0 text-slate-500 transition-transform group-open:rotate-180"
                />

              </summary>

              <nav
                aria-label="Mobile privacy policy navigation"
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

                <a
                  href="#privacy-contact"
                  className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-violet-600"
                >
                  <Mail size={16} />
                  Contact & Grievances
                </a>

              </nav>

            </details>

            {/* ============================================ */}
            {/* PRIVACY POLICY SECTIONS */}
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

                    {/* PARAGRAPHS */}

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

                    {/* POLICY POINTS */}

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
            {/* PRIVACY CONTACT */}
            {/* ============================================ */}

            <section
              id="privacy-contact"
              className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
            >

              <div className="flex items-start gap-3">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">

                  <Mail size={24} />

                </div>

                <div className="min-w-0">

                  <h2 className="text-lg font-bold text-slate-900">
                    Contact & Privacy Grievances
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    For privacy-related questions, data
                    correction requests, account deletion
                    or complaints, please contact the
                    Buddy support team.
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
                    Privacy & Email Support
                  </p>

                  <p className="mt-1 wrap-anywhere text-xs font-semibold text-violet-700 sm:text-sm">
                    info.buddy.companion@gmail.com
                  </p>

                </div>

                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-slate-400"
                />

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

                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-slate-400"
                />

              </a>

              <p className="mt-4 text-xs leading-6 text-slate-500">
                For your security, please do not send
                passwords, payment OTPs, banking
                credentials or sensitive verification
                documents through Instagram messages.
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">

                <Globe
                  size={16}
                  className="shrink-0 text-slate-400"
                />

                Operating in India

              </div>

            </section>

            {/* ============================================ */}
            {/* RELATED LEGAL INFORMATION */}
            {/* ============================================ */}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">

              <h2 className="text-base font-bold text-slate-900">
                Related Legal Information
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Please also review our Terms and Conditions
                to understand the rules and responsibilities
                associated with using Buddy.
              </p>

              <Link
                href="/terms-and-conditions"
                className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-violet-200 hover:bg-violet-50"
              >

                <div className="flex min-w-0 items-center gap-3">

                  <FileText
                    size={20}
                    className="shrink-0 text-violet-600"
                  />

                  <span className="text-sm font-semibold text-slate-700">
                    Terms & Conditions
                  </span>

                </div>

                <ArrowUpRight
                  size={17}
                  className="shrink-0 text-violet-600"
                />

              </Link>

            </section>

            {/* ============================================ */}
            {/* BOTTOM NOTICE */}
            {/* ============================================ */}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center sm:p-7">

              <ShieldCheck
                size={34}
                className="mx-auto text-emerald-500"
              />

              <h3 className="mt-3 text-base font-bold text-slate-900">
                Your Privacy. Your Trust.
              </h3>

              <p className="mx-auto mt-2 max-w-lg text-xs leading-6 text-slate-500 sm:text-sm">
                Buddy is committed to responsible data
                handling and creating a respectful
                environment for meaningful connections.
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