import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { pageFrameClass } from "@/components/landing/pageFrame";
import { HOME_FAQ } from "@/seo/homeFaq";
import { internalPath } from "@/seo/metadata";

const USES = [
  { label: "Coaching and course sites", text: "Start from the Coaching layout with a curriculum overview, enrolment flow and mentor profile." },
  { label: "Consultants and agencies", text: "Services, booking forms, service tiers and client sections you can edit and reorder." },
  { label: "Portfolios", text: "Gallery layouts and project showcases for creative work." },
  { label: "Small business and restaurant sites", text: "Business, e-commerce and restaurant layouts with menus, galleries and contact sections." },
  { label: "Blogs and newsletters", text: "A multi-page blog layout with an article list and a subscribe section." },
];

/** Add-only landing section: who Web Studio is for, a link to the guides, and the questions people ask. */
export default function HomeBuildFaq({ isDark }: { isDark: boolean }) {
  const muted = isDark ? "text-slate-300" : "text-slate-600";
  return (
    <section
      aria-labelledby="home-build-heading"
      className={cn(isDark ? "bg-slate-950 text-slate-100" : "bg-white text-slate-900")}
    >
      <div className={cn(pageFrameClass, "py-16 sm:py-24")}>
        <div className="max-w-3xl">
          <h2 id="home-build-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
            Build a website without coding
          </h2>
          <p className={cn("mt-4 text-lg leading-relaxed", muted)}>
            Web Studio is a no-code website builder. Choose a blank canvas or a ready-made template, edit the text
            directly on the page, check the tablet and mobile views, and publish to a Web Studio subdomain or your own
            domain.
          </p>
        </div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {USES.map((use) => (
            <li
              key={use.label}
              className={cn("rounded-2xl border p-5", isDark ? "border-white/10 bg-slate-900" : "border-slate-200 bg-slate-50")}
            >
              <h3 className="font-semibold">{use.label}</h3>
              <p className={cn("mt-2 text-sm leading-relaxed", muted)}>{use.text}</p>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
          <Link
            to={internalPath("/templates")}
            className={cn("inline-flex min-h-11 items-center gap-2 text-sm font-semibold", isDark ? "text-sky-400" : "text-blue-700")}
          >
            Browse templates <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to={internalPath("/guides")}
            className={cn("inline-flex min-h-11 items-center gap-2 text-sm font-semibold", isDark ? "text-sky-400" : "text-blue-700")}
          >
            Read the website building guides <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-14 max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Questions about Web Studio</h2>
          <div className="mt-6 divide-y divide-slate-200/30">
            {HOME_FAQ.map((item) => (
              <details key={item.question} className="group py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {item.question}
                  <span aria-hidden className="text-xl leading-none transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className={cn("mt-2 leading-relaxed", muted)}>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
