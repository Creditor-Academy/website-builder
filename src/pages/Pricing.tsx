import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Sparkles, ArrowRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import Footer from "./Footer";
import { useTheme } from "@/hooks/useTheme";
import { pageFrameClass } from "@/components/landing/pageFrame";
import MarketingNav from "@/components/landing/MarketingNav";
import { internalPath } from "@/seo/metadata";
import {
  ATHENA_PLANS,
  PRICING_FAQ,
  annualMonthlyPrice,
  annualYearlyPrice,
} from "@/seo/pricingFaq";

const SHARED_INCLUDED = [
  "Athena Web Studio",
  "One login, one bill",
  "7-day free trial",
  "Six tools in one platform",
];

function formatUsd(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}


export default function Pricing() {
  const { setTheme, isDark } = useTheme();
  const [isAnnual, setIsAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    document.body.style.backgroundColor = isDark ? "#020617" : "#f8fafc";
  }, [isDark]);

  return (
    <div
      className={cn(
        "min-h-screen w-full overflow-x-hidden font-sans antialiased transition-colors duration-700",
        isDark ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900",
      )}
    >
      {/* Global Marketing Navigation */}
      <MarketingNav isDark={isDark} setTheme={setTheme} activeItem="Pricing" />

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="w-full pt-28 pb-20 sm:pt-36 sm:pb-32">
        {/* ── 1. Hero Header ────────────────────────────────────────── */}
        <section className={cn(pageFrameClass, "text-center mb-16 sm:mb-20")}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col items-center"
          >
            <div
              className={cn(
                "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase mb-6 shadow-sm",
                isDark
                  ? "bg-slate-900 border border-slate-800 text-sky-400"
                  : "bg-blue-50 border border-blue-100 text-blue-700",
              )}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Transparent & Scalable Pricing</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight max-w-4xl leading-[1.1] mb-6">
              Build without limits.{" "}
              <span className="bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 dark:from-blue-400 dark:via-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                Pay as you grow.
              </span>
            </h1>

            <p
              className={cn(
                "text-lg sm:text-xl max-w-2xl leading-relaxed mb-10",
                isDark ? "text-slate-300" : "text-slate-600",
              )}
            >
              Web Studio is included with Athena LMS. One login, one bill, and a 7-day free trial. Annual billing saves 17%.
            </p>

            {/* Monthly / Annual Billing Toggle */}
            <div className="flex items-center justify-center gap-4 select-none">
              <button
                type="button"
                aria-pressed={!isAnnual}
                className={cn(
                  "text-sm font-semibold transition-colors cursor-pointer rounded-md px-1.5 py-1",
                  !isAnnual
                    ? isDark
                      ? "text-white"
                      : "text-slate-900"
                    : isDark
                    ? "text-slate-300 hover:text-white"
                    : "text-slate-600 hover:text-slate-900",
                )}
                onClick={() => setIsAnnual(false)}
              >
                Monthly Billing
              </button>

              <button
                type="button"
                role="switch"
                aria-label="Toggle annual billing"
                aria-checked={isAnnual}
                onClick={() => setIsAnnual(!isAnnual)}
                className={cn(
                  "relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2",
                  isAnnual ? "bg-blue-600" : isDark ? "bg-slate-800" : "bg-slate-300",
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                    isAnnual ? "translate-x-6" : "translate-x-0",
                  )}
                />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={isAnnual}
                  className={cn(
                    "text-sm font-semibold transition-colors cursor-pointer rounded-md px-1.5 py-1",
                    isAnnual
                      ? isDark
                        ? "text-white"
                        : "text-slate-900"
                      : isDark
                      ? "text-slate-300 hover:text-white"
                      : "text-slate-600 hover:text-slate-900",
                  )}
                  onClick={() => setIsAnnual(true)}
                >
                  Annual Billing
                </button>
                <span className="inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  Save 17%
                </span>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ── 2. Pricing Cards Grid ─────────────────────────────────── */}
        <section className={cn(pageFrameClass, "mb-20 sm:mb-28")}>
          <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-3 items-stretch">
            {ATHENA_PLANS.map((plan, index) => {
              const price = isAnnual ? annualMonthlyPrice(plan.monthlyPrice) : plan.monthlyPrice;
              const yearly = annualYearlyPrice(plan.monthlyPrice);
              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className={cn(
                    "relative flex flex-col justify-between rounded-2xl p-6 sm:p-8 transition-all duration-300",
                    isDark
                      ? "bg-slate-900/50 border border-slate-800 hover:border-slate-700 shadow-sm hover:shadow-md"
                      : "bg-white border border-slate-200/80 hover:border-slate-300 shadow-sm hover:shadow-md",
                  )}
                >
                  <div>
                    <h3 className="mb-6 text-xl font-bold">{plan.name}</h3>
                    <div className="mb-6 border-b border-slate-200/60 pb-6 dark:border-slate-800">
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-black tracking-tight sm:text-5xl">{formatUsd(price)}</span>
                        <span className={cn("text-xs font-semibold", isDark ? "text-slate-300" : "text-slate-600")}>/month</span>
                      </div>
                      {isAnnual ? (
                        <p className="mt-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          Billed annually ({formatUsd(yearly)}/year), 17% off
                        </p>
                      ) : (
                        <p className={cn("mt-1.5 text-[11px]", isDark ? "text-slate-300" : "text-slate-600")}>Billed monthly</p>
                      )}
                    </div>
                    <div className="mb-8 space-y-3">
                      <p className={cn("text-xs font-bold uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>
                        Included with every plan
                      </p>
                      <ul className="space-y-2.5">
                        {SHARED_INCLUDED.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5 text-xs font-medium leading-relaxed">
                            <span className="mt-0.5 flex-shrink-0 rounded-full bg-emerald-500/20 p-0.5 text-emerald-700 dark:text-emerald-300">
                              <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                            </span>
                            <span className={isDark ? "text-slate-300" : "text-slate-700"}>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <Link
                    to="/login?mode=signup"
                    className={cn(
                      "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold uppercase tracking-wider shadow-sm transition-all duration-200",
                      isDark ? "bg-slate-800 text-white hover:bg-slate-700" : "bg-slate-900 text-white hover:bg-slate-800",
                    )}
                  >
                    <span>Start 7-day trial</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>


        {/* ── 4. Frequently Asked Questions (FAQ) ───────────────────── */}
        <section className={cn(pageFrameClass, "mb-20 sm:mb-28 max-w-4xl")}>
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-3">
              Frequently Asked Questions
            </h2>
            <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>
              Everything you need to know about Athena Web Studio billing and subscriptions.
            </p>
          </div>

          <div className="space-y-3">
            {PRICING_FAQ.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className={cn(
                    "rounded-xl border transition-all duration-200 overflow-hidden",
                    isDark
                      ? "bg-slate-900/60 border-slate-800"
                      : "bg-white border-slate-200/80 shadow-sm",
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`pricing-faq-${idx}`}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between p-4 sm:p-5 text-left font-semibold text-sm sm:text-base gap-4"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "w-4 h-4 shrink-0 transition-transform duration-300",
                        isDark ? "text-slate-300" : "text-slate-600",
                        isOpen && "rotate-180 text-blue-600 dark:text-blue-400",
                      )}
                    />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        id={`pricing-faq-${idx}`}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className={cn(
                          "px-4 pb-5 sm:px-5 text-xs sm:text-sm leading-relaxed border-t",
                          isDark ? "border-slate-800/80 text-slate-300" : "border-slate-100 text-slate-600",
                        )}
                      >
                        <div className="pt-3">{faq.answer}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 5. Bottom Conversion Call to Action ────────────────────── */}
        <section className={cn(pageFrameClass, "mb-10")}>
          <div
            className={cn(
              "relative overflow-hidden rounded-3xl p-8 sm:p-14 text-center border shadow-xl",
              isDark
                ? "bg-gradient-to-b from-slate-900 to-slate-950 border-slate-800 shadow-blue-500/5"
                : "bg-gradient-to-b from-blue-50/80 to-white border-blue-100 shadow-blue-500/5",
            )}
          >
            {/* Ambient background glow */}
            <div
              className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"
              aria-hidden="true"
            />

            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4 relative z-10">
              Ready to build your masterpiece?
            </h2>
            <p
              className={cn(
                "text-sm sm:text-base max-w-xl mx-auto mb-8 relative z-10",
                isDark ? "text-slate-300" : "text-slate-600",
              )}
            >
              Start a 7-day free trial. Web Studio is included with Athena LMS: one login, one bill.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10">
              <Link
                to="/login?mode=signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-7 py-3.5 shadow-lg shadow-blue-500/25 transition-all duration-200 hover:-translate-y-0.5"
              >
                <span>Start 7-day trial</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={internalPath("/templates")}
                className={cn(
                  "w-full sm:w-auto inline-flex items-center justify-center rounded-xl font-semibold text-sm px-6 py-3.5 transition-all duration-200 border",
                  isDark
                    ? "border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300"
                    : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm",
                )}
              >
                Explore Templates
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Global Footer */}
      <Footer isDark={isDark} />
    </div>
  );
}
