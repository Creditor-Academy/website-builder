import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/Common/BrandLogo";
import { pageFrameClass } from "@/components/landing/pageFrame";
import { internalPath } from "@/seo/metadata";
import { useOptionalCookieConsent } from "@/components/privacy/CookieConsentContext";

const exploreLinks = [
  { label: "Features", to: "/features" },
  { label: "Templates", to: "/templates" },
  { label: "Pricing", to: "/pricing" },
  { label: "Resources", to: "/resources" },
  { label: "Guides", to: "/guides" },
];

const legalLinks = [
  { label: "Privacy Policy", to: "/privacy-policy" },
  { label: "Cookie Policy", to: "/cookie-policy" },
  { label: "Terms of Service", to: "/terms-of-service" },
];

export default function Footer({ isDark = true }: { isDark?: boolean }) {
  const cookieConsent = useOptionalCookieConsent();
  return (
    <footer
      className={cn(
        "border-t transition-colors duration-1000",
        isDark
          ? "border-white/10 bg-[#0F172A] text-white"
          : "border-[#E5E7EB] bg-[#F8FAFC] text-[#0F172A]",
      )}
    >
      <div className={cn(pageFrameClass, "py-10 sm:py-16")}>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand */}
          <div className="space-y-4 sm:space-y-5 sm:col-span-2 lg:col-span-5 min-w-0">
            <BrandLogo
              className={cn("min-w-0", isDark ? "text-white" : "text-[#0F172A]")}
              imgClassName="h-9 w-9 sm:h-11 sm:w-11"
            />
            <p
              className={cn(
                "max-w-md text-sm leading-relaxed sm:text-[15px]",
                isDark ? "text-slate-300" : "text-slate-700",
              )}
            >
              Build modern, responsive websites with powerful tools, flexible layouts, and complete
              creative control — no coding required.
            </p>
          </div>

          {/* Explore */}
          <div className="min-w-0 lg:col-span-3 lg:col-start-7">
            <h2
              className={cn(
                "mb-3 text-xs font-bold tracking-[0.14em] uppercase sm:mb-4",
                isDark ? "text-slate-200" : "text-[#0F172A]",
              )}
            >
              Explore
            </h2>
            <ul className="space-y-0.5">
              {exploreLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={internalPath(link.to)}
                    className={cn(
                      "inline-flex min-h-11 items-center py-2 text-sm font-medium transition-colors",
                      isDark
                        ? "text-slate-300 hover:text-white"
                        : "text-slate-700 hover:text-[#0F172A]",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div className="min-w-0 lg:col-span-3">
            <h2
              className={cn(
                "mb-3 text-xs font-bold tracking-[0.14em] uppercase sm:mb-4",
                isDark ? "text-slate-200" : "text-[#0F172A]",
              )}
            >
              Legal
            </h2>
            <ul className="space-y-0.5">
              {legalLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={internalPath(link.to)}
                    className={cn(
                      "inline-flex min-h-11 items-center py-2 text-sm font-medium transition-colors",
                      isDark
                        ? "text-slate-300 hover:text-white"
                        : "text-slate-700 hover:text-[#0F172A]",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              {cookieConsent && (
                <li>
                  <button
                    type="button"
                    onClick={cookieConsent.openSettings}
                    className={cn(
                      "inline-flex min-h-11 items-center py-2 text-sm font-medium transition-colors cursor-pointer",
                      isDark
                        ? "text-slate-300 hover:text-white"
                        : "text-slate-700 hover:text-[#0F172A]",
                    )}
                  >
                    Cookie Settings
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className={cn(
            "mt-8 flex flex-col items-start justify-between gap-2 border-t pt-5 text-xs font-medium sm:mt-12 sm:flex-row sm:items-center sm:gap-4 sm:pt-6",
            isDark ? "border-white/10 text-slate-300" : "border-[#E5E7EB] text-slate-700",
          )}
        >
          <p className="min-w-0">© {new Date().getFullYear()} Web Studio. All rights reserved.</p>
          <p className="flex flex-wrap items-center gap-1.5">
            Powered by{" "}
            <a
              href="https://lmsathena.com"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex min-h-11 items-center py-2 font-semibold transition-colors",
                isDark ? "text-white hover:text-slate-200" : "text-[#0F172A] hover:text-[#1E293B]",
              )}
            >
              Athena LMS
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
