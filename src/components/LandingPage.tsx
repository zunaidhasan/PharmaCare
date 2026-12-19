import React, { useState } from "react";
import { ArrowRight, ShieldCheck, ClipboardList, ShoppingBag, PackageCheck, Menu, X } from "lucide-react";
import { PublicSummary, Role } from "../types";

import heroPharmacyImg from "../assets/images/hero_modern_pharmacy_1797659962490.jpg";
import inventoryShelvesImg from "../assets/images/feature_inventory_shelves_1797659961109.jpg";
import pharmacistConsultImg from "../assets/images/feature_pharmacist_consult_1797659962063.jpg";

interface LandingPageProps {
  summary: PublicSummary | null;
  onNavigateLogin: (preferredRole?: Role) => void;
}

const HERO_IMG = heroPharmacyImg;
const INVENTORY_IMG = inventoryShelvesImg;
const CONSULT_IMG = pharmacistConsultImg;

export default function LandingPage({ summary, onNavigateLogin }: LandingPageProps) {
  const [activeWorkflow, setActiveWorkflow] = useState<Role>(Role.Admin);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [invImgError, setInvImgError] = useState(false);
  const [consultImgError, setConsultImgError] = useState(false);

  const workflowDetails: Record<
    Role,
    {
      title: string;
      audience: string;
      description: string;
      outcomes: string[];
      cta: string;
    }
  > = {
    [Role.Admin]: {
      title: "Pharmacy Administration Console",
      audience: "For pharmacy owners and head pharmacists",
      description:
        "Maintain complete control over medicine stock ledgers, lot expiry schedules, revenue reporting, prescription sign-offs, and staff accounts from a single structured dashboard.",
      outcomes: [
        "Monitor revenue trends and category distribution with real-time invoice ledgers",
        "Receive immediate low-stock and near-expiry alerts with one-click restock or clearance adjustments",
        "Review and authorize incoming digital prescriptions against active shelf inventory",
        "Provision and manage Pharmacist Staff accounts with role-scoped access control",
      ],
      cta: "Sign in to Admin Console",
    },
    [Role.Staff]: {
      title: "Point of Sale & Dispensing Portal",
      audience: "For licensed pharmacists and counter staff",
      description:
        "Process walk-in and pending patient orders rapidly with live inventory filtering, automated tax calculation, server-verified totals, and printable clinical receipts.",
      outcomes: [
        "Build checkout slips quickly by filtering generic names, brands, or therapeutic classes",
        "Deduct dispensed quantities atomically to prevent overselling across counters",
        "Switch smoothly between cash, card, and mobile payment settlements",
        "Search past invoices and generate clean, branded PharmaCare ZH Labs receipts",
      ],
      cta: "Sign in to Staff Portal",
    },
    [Role.Customer]: {
      title: "Patient Catalog & Prescription Portal",
      audience: "For registered patients and clinic customers",
      description:
        "Browse available over-the-counter and prescription medications, upload prescription notes for automated transcription, and submit pickup or delivery requests safely.",
      outcomes: [
        "Search clear generic formulations, dosage strengths, and safety precautions",
        "Upload prescription images or paste clinical notes for instant item matching",
        "Track prescription verification status and submitted order requests in one view",
        "Send matched treatments straight into your order basket with transparent pricing",
      ],
      cta: "Sign in to Patient Portal",
    },
  };

  const currentFlow = workflowDetails[activeWorkflow];

  return (
    <div className="min-h-screen bg-[#F7F9FA] text-[#0F1F24] flex flex-col">
      {/* Top Bar Contract: 3 exact zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#DCE4E8]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-[#0F1F24] whitespace-nowrap shrink-0 font-[var(--font-display)]"
          >
            PharmaCare
          </a>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#33474E]">
            <a
              href="#capabilities"
              className="hover:text-[#0D6E64] transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
            >
              Capabilities
            </a>
            <a
              href="#workflows"
              className="hover:text-[#0D6E64] transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
            >
              Workflows
            </a>
            <a
              href="#standards"
              className="hover:text-[#0D6E64] transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
            >
              Compliance
            </a>
            <a
              href="#zh-labs"
              className="hover:text-[#0D6E64] transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
            >
              ZH Labs
            </a>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateLogin()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E64]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-[#33474E] hover:bg-[#EDF6F5] cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation sheet */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#DCE4E8] bg-white px-6 py-4 space-y-3 text-sm font-medium text-[#33474E]">
            <a href="#capabilities" onClick={() => setMobileMenuOpen(false)} className="block py-1 hover:text-[#0D6E64]">
              Capabilities
            </a>
            <a href="#workflows" onClick={() => setMobileMenuOpen(false)} className="block py-1 hover:text-[#0D6E64]">
              Workflows
            </a>
            <a href="#standards" onClick={() => setMobileMenuOpen(false)} className="block py-1 hover:text-[#0D6E64]">
              Compliance
            </a>
            <a href="#zh-labs" onClick={() => setMobileMenuOpen(false)} className="block py-1 hover:text-[#0D6E64]">
              ZH Labs
            </a>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* 1. Hero Section — Asymmetric 2-column split with items-stretch */}
        <section className="max-w-7xl mx-auto px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div className="space-y-6">
                <p className="text-sm font-medium text-[#0D6E64]">
                  Pharmacy Management System <span aria-hidden="true" className="mx-1.5 text-[#9AAAB4]">·</span> A product of ZH Labs
                </p>

                <h1 className="text-[clamp(2.25rem,4vw,3.6rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#0F1F24] text-balance">
                  Clinical precision for modern pharmacy operations.
                </h1>

                <p className="text-base md:text-lg text-[#33474E] leading-relaxed max-w-xl">
                  Manage active stock ledgers, verify digital prescriptions, settle point-of-sale invoices, and serve patients through one role-secured workspace built for daily reliability.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => onNavigateLogin()}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E64]"
                  >
                    <span>Open Login Console</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href="#capabilities"
                    className="text-sm font-medium text-[#0F1F24] hover:text-[#0D6E64] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    Explore system modules
                  </a>
                </div>
              </div>

              <div className="pt-10 mt-8 border-t border-[#DCE4E8] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#5C7077]">
                <span>Role-based access control</span>
                <span aria-hidden="true">·</span>
                <span>Automated prescription transcription</span>
                <span aria-hidden="true">·</span>
                <span>Server-verified billing</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-[#DCE4E8] bg-[#E8EEF1]">
                {!heroImgError ? (
                  <img
                    src={HERO_IMG}
                    alt="Modern daylight clinical pharmacy interior with neatly arranged oak shelving and teal medication cartons"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#EDF6F5] to-[#DCE4E8]">
                    <PackageCheck className="h-10 w-10 text-[#0D6E64] mb-3" />
                    <p className="text-sm font-semibold text-[#0F1F24]">PharmaCare Clinical Workspace</p>
                    <p className="text-xs text-[#5C7077] mt-1">A product of ZH Labs</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width 4-column benchmark strip below the hero split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-y border-[#DCE4E8] divide-y lg:divide-y-0 lg:divide-x divide-[#DCE4E8] bg-white">
            <div className="p-6">
              <p className="text-2xl font-bold text-[#0F1F24] font-mono tabular-nums">
                {summary ? summary.totalMedicines : 8}
              </p>
              <p className="text-xs font-medium text-[#5C7077] mt-1">Active catalog SKUs tracked</p>
            </div>
            <div className="p-6">
              <p className="text-2xl font-bold text-[#0F1F24] font-mono tabular-nums">
                {summary ? summary.totalCategories : 7}
              </p>
              <p className="text-xs font-medium text-[#5C7077] mt-1">Therapeutic drug classes</p>
            </div>
            <div className="p-6">
              <p className="text-2xl font-bold text-[#0F1F24] font-mono tabular-nums">3</p>
              <p className="text-xs font-medium text-[#5C7077] mt-1">Protected role portals</p>
            </div>
            <div className="p-6">
              <p className="text-2xl font-bold text-[#0F1F24] font-mono tabular-nums">45 days</p>
              <p className="text-xs font-medium text-[#5C7077] mt-1">Advance expiry watch window</p>
            </div>
          </div>
        </section>

        {/* 2. Core Capabilities — Asymmetric Bento Grid */}
        <section id="capabilities" className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-12 space-y-3">
            <p className="text-sm font-medium text-[#0D6E64]">Core capabilities</p>
            <h2 className="text-3xl lg:text-4xl font-bold tracking-[-0.025em] text-[#0F1F24] text-balance">
              Every dispensary workflow connected on a single ledger.
            </h2>
            <p className="text-base text-[#33474E] leading-relaxed">
              From shelf receipt to final printed voucher, every stock change and prescription approval updates across authorized teams without manual reconciliation.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Wide Marquee Card 01 */}
            <article className="lg:col-span-2 bg-white border border-[#DCE4E8] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-mono text-[#5C7077] tabular-nums">01. Inventory Ledger</p>
                  <h3 className="text-xl font-bold text-[#0F1F24] tracking-tight">
                    Real-time stock control and batch expiry tracking
                  </h3>
                  <p className="text-sm text-[#33474E] leading-relaxed">
                    Monitor unit quantities against minimum safety thresholds, locate medicines by aisle and shelf bin, and apply clearance adjustments before lot expiration windows close.
                  </p>
                </div>
                <p className="text-xs text-[#5C7077] border-t border-[#DCE4E8] pt-4">
                  Instant low-stock warnings · Shelf-level coordinates · One-click restock
                </p>
              </div>
              <div className="md:col-span-6 h-56 md:h-auto bg-[#E8EEF1] border-t md:border-t-0 md:border-l border-[#DCE4E8]">
                {!invImgError ? (
                  <img
                    src={INVENTORY_IMG}
                    alt="Minimalist white medication cartons and frosted glass vials arranged neatly on aluminum pharmacy shelving"
                    referrerPolicy="no-referrer"
                    onError={() => setInvImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#EDF6F5] text-[#0D6E64]">
                    <PackageCheck className="h-8 w-8" />
                  </div>
                )}
              </div>
            </article>

            {/* Compact Card 02 */}
            <article className="bg-white border border-[#DCE4E8] rounded-xl p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-mono text-[#5C7077] tabular-nums">02. Point of Sale</p>
                <h3 className="text-xl font-bold text-[#0F1F24] tracking-tight">
                  Atomic billing with verified totals
                </h3>
                <p className="text-sm text-[#33474E] leading-relaxed">
                  Totals, taxes, and discounts are calculated server-side against current catalog prices, preventing price drift and deducting stock immediately upon checkout.
                </p>
              </div>
              <p className="text-xs text-[#5C7077] border-t border-[#DCE4E8] pt-4">
                Cash, Card &amp; Mobile Pay · Printable clinic receipts
              </p>
            </article>

            {/* Compact Card 03 */}
            <article className="bg-white border border-[#DCE4E8] rounded-xl p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-mono text-[#5C7077] tabular-nums">03. Access Security</p>
                <h3 className="text-xl font-bold text-[#0F1F24] tracking-tight">
                  Authenticated role isolation
                </h3>
                <p className="text-sm text-[#33474E] leading-relaxed">
                  All management routes redirect through the login console. Credentials are salted and scrypt-hashed on the server with time-bounded bearer sessions held strictly in memory.
                </p>
              </div>
              <p className="text-xs text-[#5C7077] border-t border-[#DCE4E8] pt-4">
                Admin · Pharmacist Staff · Patient isolation
              </p>
            </article>

            {/* Wide Marquee Card 04 */}
            <article className="lg:col-span-2 bg-white border border-[#DCE4E8] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 h-56 md:h-auto bg-[#E8EEF1] border-b md:border-b-0 md:border-r border-[#DCE4E8] order-2 md:order-1">
                {!consultImgError ? (
                  <img
                    src={CONSULT_IMG}
                    alt="Pharmacist reviewing digital prescription verification notes on a tablet at a modern pharmacy counter"
                    referrerPolicy="no-referrer"
                    onError={() => setConsultImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#EDF6F5] text-[#0D6E64]">
                    <ShieldCheck className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="md:col-span-6 p-7 flex flex-col justify-between space-y-6 order-1 md:order-2">
                <div className="space-y-3">
                  <p className="text-xs font-mono text-[#5C7077] tabular-nums">04. Prescription Review</p>
                  <h3 className="text-xl font-bold text-[#0F1F24] tracking-tight">
                    Structured transcription and pharmacist approval
                  </h3>
                  <p className="text-sm text-[#33474E] leading-relaxed">
                    Patients upload prescription images or clinical notes for automated drug extraction and catalog matching. Licensed staff verify dosage and stock availability before release.
                  </p>
                </div>
                <p className="text-xs text-[#5C7077] border-t border-[#DCE4E8] pt-4">
                  Confidence scoring · Generic matching · Approval audit trail
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* 3. Role-Based Workflows — Interactive Segmented Switcher */}
        <section id="workflows" className="bg-white border-y border-[#DCE4E8]">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="space-y-3 max-w-xl">
                <p className="text-sm font-medium text-[#0D6E64]">Dedicated workspaces</p>
                <h2 className="text-3xl lg:text-4xl font-bold tracking-[-0.025em] text-[#0F1F24] text-balance">
                  Purpose-built portals for every role on your team.
                </h2>
              </div>

              {/* Interactive segmented control (allowed functional filter buttons) */}
              <div
                className="inline-flex items-center gap-1 p-1 bg-[#F1F5F7] rounded-lg border border-[#DCE4E8] self-start lg:self-auto"
                role="tablist"
                aria-label="Workspace roles"
              >
                {[
                  { role: Role.Admin, label: "Administrator", icon: ShieldCheck },
                  { role: Role.Staff, label: "Pharmacist Staff", icon: ClipboardList },
                  { role: Role.Customer, label: "Patient Portal", icon: ShoppingBag },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeWorkflow === tab.role;
                  return (
                    <button
                      key={tab.role}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveWorkflow(tab.role)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "bg-white text-[#0F1F24] shadow-xs"
                          : "text-[#5C7077] hover:text-[#0F1F24]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border border-[#DCE4E8] rounded-xl p-7 lg:p-10 bg-[#F7F9FA]">
              <div className="lg:col-span-6 space-y-5">
                <p className="text-xs font-medium text-[#5C7077]">{currentFlow.audience}</p>
                <h3 className="text-2xl font-bold text-[#0F1F24] tracking-tight">
                  {currentFlow.title}
                </h3>
                <p className="text-sm sm:text-base text-[#33474E] leading-relaxed">
                  {currentFlow.description}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigateLogin(activeWorkflow)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{currentFlow.cta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 border-t lg:border-t-0 lg:border-l border-[#DCE4E8] pt-6 lg:pt-0 lg:pl-8">
                <p className="text-xs font-semibold text-[#0F1F24] mb-4">Key operational outcomes</p>
                <ul className="divide-y divide-[#DCE4E8]">
                  {currentFlow.outcomes.map((item, idx) => (
                    <li key={idx} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3 text-sm text-[#33474E]">
                      <span className="font-mono text-xs text-[#0D6E64] pt-0.5 tabular-nums shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Proof & Engineering Standards (ZH Labs Dark Pine Band) */}
        <section id="standards" className="bg-[#0D1B1E] text-[#F1F5F6]">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-sm font-medium text-[#7AD2C6]">Built by ZH Labs</p>
                <h2 className="text-3xl lg:text-4xl font-bold tracking-[-0.02em] text-white text-balance">
                  Engineered for clarity under daily counter pressure.
                </h2>
                <p className="text-sm sm:text-base text-[#C4D3D6] leading-relaxed">
                  ZH Labs designs clinical operational software that prioritizes speed, auditability, and zero visual clutter so pharmacists spend more time verifying care and less time fighting spreadsheets.
                </p>
              </div>

              <div className="lg:col-span-7 space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-b border-white/15 pb-8">
                  <div>
                    <p className="text-2xl font-bold text-white font-mono tabular-nums">100%</p>
                    <p className="text-xs text-[#B5C7CA] mt-1">Server-verified invoice pricing and tax calculation</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white font-mono tabular-nums">scrypt</p>
                    <p className="text-xs text-[#B5C7CA] mt-1">Salted password hashing with constant-time checks</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white font-mono tabular-nums">24h</p>
                    <p className="text-xs text-[#B5C7CA] mt-1">Expiring bearer session tokens kept in memory</p>
                  </div>
                </div>

                <blockquote className="space-y-4">
                  <p className="text-base sm:text-lg text-[#EAF1F2] leading-relaxed">
                    &ldquo;Before moving to PharmaCare from ZH Labs, expiry checks and prescription reconciliation took hours every Friday. Having stock deductions, low-unit alerts, and verified Rx matching in one calm workspace cut our end-of-week audit down to under fifteen minutes.&rdquo;
                  </p>
                  <footer className="text-sm text-[#B5C7CA]">
                    <span className="font-semibold text-white">Dr. Hannah Patel, PharmD</span>
                    <span aria-hidden="true" className="mx-2 text-white/30">·</span>
                    <span>Lead Pharmacist, Northbridge Community Pharmacy</span>
                  </footer>
                </blockquote>
              </div>
            </div>
          </div>
        </section>

        {/* 5. ZH Labs Callout & Final Conversion Block */}
        <section id="zh-labs" className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="bg-white border border-[#DCE4E8] rounded-xl p-8 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-2.5 max-w-xl">
              <p className="text-sm font-medium text-[#0D6E64]">ZH Labs Product Suite</p>
              <h2 className="text-2xl lg:text-3xl font-bold tracking-[-0.02em] text-[#0F1F24] text-balance">
                Ready to enter the PharmaCare management system?
              </h2>
              <p className="text-sm sm:text-base text-[#33474E]">
                All administrative, dispensing, and patient workspaces are accessed through the authenticated Login Console.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateLogin()}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Proceed to Login Console</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#DCE4E8] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6 text-sm text-[#5C7077]">
          <div className="space-y-1">
            <p className="font-bold text-[#0F1F24] font-[var(--font-display)]">PharmaCare</p>
            <p className="text-xs">Pharmacy Management System · A product of ZH Labs</p>
          </div>

          <nav className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#33474E]">
            <a href="#capabilities" className="hover:text-[#0D6E64] transition-colors">Capabilities</a>
            <a href="#workflows" className="hover:text-[#0D6E64] transition-colors">Workflows</a>
            <a href="#standards" className="hover:text-[#0D6E64] transition-colors">Compliance</a>
            <button
              type="button"
              onClick={() => onNavigateLogin()}
              className="hover:text-[#0D6E64] transition-colors cursor-pointer"
            >
              Login Console
            </button>
          </nav>

          <p className="text-xs">© 2026 ZH Labs. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
