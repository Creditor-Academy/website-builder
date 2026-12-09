import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import MarketingNav from "@/components/landing/MarketingNav";
import Footer from "./Footer";
import { pageFrameClass } from "@/components/landing/pageFrame";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { GUIDES } from "@/content/guides";
import { internalPath } from "@/seo/metadata";

/** Index of the Web Studio how-to guides. */
export default function Guides() {
  const { isDark, setTheme } = useTheme();

  return (
    <div
      className={cn(
        "min-h-screen w-full overflow-x-hidden font-sans antialiased",
        isDark ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900",
      )}
    >
      <MarketingNav isDark={isDark} setTheme={setTheme} />
      <main id="main-content" tabIndex={-1} className={cn(pageFrameClass, "pt-28 pb-20 sm:pt-36 sm:pb-28")}>
        <header className="max-w-3xl">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Web Studio guides</h1>
          <p className={cn("mt-5 text-lg leading-relaxed", isDark ? "text-slate-300" : "text-slate-600")}>
            Step-by-step guides for building and publishing a website without writing code: choose a starting point,
            edit on the visual canvas, check mobile and tablet views, and go live on a subdomain or your own domain.
          </p>
        </header>

        <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((guide) => (
            <li
              key={guide.slug}
              className={cn(
                "flex flex-col overflow-hidden rounded-2xl border",
                isDark ? "border-white/10 bg-slate-900" : "border-slate-200 bg-white",
              )}
            >
              <Link to={internalPath(`/guides/${guide.slug}`)} className="block">
                <img
                  src={guide.image}
                  alt={guide.imageAlt}
                  width={1040}
                  height={648}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover object-top"
                />
              </Link>
              <div className="flex flex-1 flex-col p-6">
                <p className={cn("text-xs font-semibold uppercase tracking-wide", isDark ? "text-sky-400" : "text-blue-700")}>
                  {guide.category} · {guide.readTime}
                </p>
                <h2 className="mt-2 text-xl font-bold leading-snug">
                  <Link to={internalPath(`/guides/${guide.slug}`)} className="hover:underline">
                    {guide.title}
                  </Link>
                </h2>
                <p className={cn("mt-3 flex-1 text-sm leading-relaxed", isDark ? "text-slate-300" : "text-slate-600")}>
                  {guide.description}
                </p>
                <Link
                  to={internalPath(`/guides/${guide.slug}`)}
                  className={cn(
                    "mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold",
                    isDark ? "text-sky-400" : "text-blue-700",
                  )}
                >
                  Read the guide <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </main>
      <Footer isDark={isDark} />
    </div>
  );
}
