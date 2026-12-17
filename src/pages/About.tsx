import { Link } from "react-router-dom";
import Footer from "./Footer";
import { cn } from "@/lib/utils";
import MarketingNav from "@/components/landing/MarketingNav";
import { pageFrameClass } from "@/components/landing/pageFrame";
import { useTheme } from "@/hooks/useTheme";
import { HOME_FAQ } from "@/seo/homeFaq";
import { OFFICE_ADDRESS, internalPath } from "@/seo/metadata";
import { ATHENA_PLANS } from "@/seo/pricingFaq";

const links = [
  { label: "Features", to: "/features" },
  { label: "Templates", to: "/templates" },
  { label: "Pricing", to: "/pricing" },
  { label: "Guides", to: "/guides" },
  { label: "Contact", to: "/contact" },
];

/**
 * Public about page. Copy is limited to facts already published on the site
 * and the 14 Dec 2026 product facts (plans, trial, office).
 */
export default function About() {
  const { setTheme, isDark } = useTheme();
  const muted = isDark ? "text-slate-300" : "text-slate-700";

  return (
    <div className={cn("min-h-screen w-full", isDark ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900")}>
      <MarketingNav isDark={isDark} setTheme={setTheme} />
      <main id="main-content" tabIndex={-1} className="w-full pb-20 pt-28 sm:pb-28 sm:pt-36">
        <article className={cn(pageFrameClass, "max-w-3xl")}>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            A no-code website builder from Athena LMS
          </h1>
          <p className={cn("mt-6 text-lg leading-relaxed", muted)}>{HOME_FAQ[0]?.answer}</p>
          <p className={cn("mt-4 leading-relaxed", muted)}>{HOME_FAQ[2]?.answer}</p>
          <p className={cn("mt-4 leading-relaxed", muted)}>{HOME_FAQ[3]?.answer}</p>
          <p className={cn("mt-4 leading-relaxed", muted)}>{HOME_FAQ[4]?.answer}</p>

          <h2 className="mt-12 text-2xl font-bold tracking-tight">One login, one bill</h2>
          <p className={cn("mt-4 leading-relaxed", muted)}>
            Web Studio is included with Athena LMS. You get one login, one bill, and a 7-day free trial. Six tools in one platform.
          </p>
          <ul className={cn("mt-4 list-disc space-y-2 pl-6 leading-relaxed", muted)}>
            {ATHENA_PLANS.map((plan) => (
              <li key={plan.id}>
                {plan.name}: ${plan.monthlyPrice} per month
              </li>
            ))}
            <li>Annual billing saves 17%.</li>
          </ul>
          <p className="mt-4">
            <Link to={internalPath("/pricing")} className="font-semibold text-blue-700 underline dark:text-blue-300">
              See pricing
            </Link>
          </p>

          <h2 className="mt-12 text-2xl font-bold tracking-tight">Office</h2>
          <p className={cn("mt-4 leading-relaxed", muted)}>{OFFICE_ADDRESS}</p>

          <h2 className="mt-12 text-2xl font-bold tracking-tight">Explore</h2>
          <ul className="mt-4 space-y-1">
            {links.map((link) => (
              <li key={link.to}>
                <Link
                  to={internalPath(link.to)}
                  className="inline-flex min-h-11 items-center font-medium text-blue-700 underline dark:text-blue-300"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </article>
      </main>
      <Footer isDark={isDark} />
    </div>
  );
}
