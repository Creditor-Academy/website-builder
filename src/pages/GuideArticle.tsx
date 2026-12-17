import { Link, useParams } from "react-router-dom";
import MarketingNav from "@/components/landing/MarketingNav";
import Footer from "./Footer";
import NotFound from "./NotFound";
import { pageFrameClass } from "@/components/landing/pageFrame";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { GUIDES, getGuide } from "@/content/guides";
import { internalPath } from "@/seo/metadata";

/** One Web Studio how-to guide, rendered from src/content/guides.ts. */
export default function GuideArticle() {
  const { slug = "" } = useParams();
  const { isDark, setTheme } = useTheme();
  const guide = getGuide(slug);
  if (!guide) return <NotFound />;

  const muted = isDark ? "text-slate-300" : "text-slate-600";
  const related = guide.related.map((id) => GUIDES.find((entry) => entry.slug === id)).filter(Boolean);

  return (
    <div
      className={cn(
        "min-h-screen w-full overflow-x-hidden font-sans antialiased",
        isDark ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900",
      )}
    >
      <MarketingNav isDark={isDark} setTheme={setTheme} />
      <main id="main-content" tabIndex={-1} className={cn(pageFrameClass, "pt-28 pb-20 sm:pt-36 sm:pb-28")}>
        <article className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb" className={cn("mb-6 text-sm", muted)}>
            <Link to="/" className="hover:underline">Home</Link>
            {" / "}
            <Link to={internalPath("/guides")} className="hover:underline">Guides</Link>
          </nav>
          <p className={cn("text-xs font-semibold uppercase tracking-wide", isDark ? "text-sky-400" : "text-blue-700")}>
            {guide.category} · {guide.readTime}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{guide.title}</h1>
          <p className={cn("mt-3 text-sm", muted)}>By the Athena Editorial Team · {guide.date}</p>

          <img
            src={guide.image}
            alt={guide.imageAlt}
            width={1040}
            height={648}
            sizes="(min-width: 768px) 768px, 100vw"
            decoding="async"
            {...({ fetchpriority: "high" } as React.ImgHTMLAttributes<HTMLImageElement>)}
            className="mt-8 w-full rounded-2xl border border-slate-200/60"
          />

          {guide.intro.map((paragraph) => (
            <p key={paragraph} className={cn("mt-6 text-lg leading-relaxed", muted)}>{paragraph}</p>
          ))}

          {guide.sections.map((section) => (
            <section key={section.heading} className="mt-12">
              <h2 className="text-2xl font-bold tracking-tight">{section.heading}</h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className={cn("mt-4 leading-relaxed", muted)}>{paragraph}</p>
              ))}
              {section.bullets ? (
                <ul className={cn("mt-4 list-disc space-y-2 pl-6 leading-relaxed", muted)}>
                  {section.bullets.map((item) => <li key={item}>{item}</li>)}
                </ul>
              ) : null}
              {section.numbered ? (
                <ol className={cn("mt-4 list-decimal space-y-2 pl-6 leading-relaxed", muted)}>
                  {section.numbered.map((item) => <li key={item}>{item}</li>)}
                </ol>
              ) : null}
              {section.image ? (
                <img
                  src={section.image}
                  alt={section.imageAlt ?? ""}
                  width={section.image.includes("mobile") ? 390 : 1200}
                  height={section.image.includes("mobile") ? 844 : 750}
                  loading="lazy"
                  decoding="async"
                  sizes={section.image.includes("mobile") ? "390px" : "(min-width: 768px) 768px, 100vw"}
                  className={cn(
                    "mt-6 rounded-2xl border border-slate-200/60",
                    section.image.includes("mobile") ? "mx-auto max-h-[32rem] w-auto" : "w-full",
                  )}
                />
              ) : null}
            </section>
          ))}

          <section className="mt-12">
            <h2 className="text-2xl font-bold tracking-tight">{guide.checklistHeading}</h2>
            <ul className={cn("mt-4 list-disc space-y-2 pl-6 leading-relaxed", muted)}>
              {guide.checklist.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>

          <section className="mt-12">
            <h2 className="text-2xl font-bold tracking-tight">Frequently asked questions</h2>
            <dl className="mt-4 space-y-5">
              {guide.faq.map((item) => (
                <div key={item.question}>
                  <dt className="font-semibold">{item.question}</dt>
                  <dd className={cn("mt-1 leading-relaxed", muted)}>{item.answer}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section
            className={cn(
              "mt-14 rounded-2xl border p-6",
              isDark ? "border-white/10 bg-slate-900" : "border-slate-200 bg-white",
            )}
          >
            <h2 className="text-xl font-bold">Next step</h2>
            <p className={cn("mt-2", muted)}>{guide.cta.text}</p>
            <Link
              to={internalPath(guide.cta.href)}
              className="mt-4 inline-flex h-12 items-center rounded-full bg-gradient-to-r from-[#005EC4] to-[#0070E0] px-7 text-sm font-semibold text-white"
            >
              {guide.cta.label}
            </Link>
            <p className={cn("mt-4 text-sm", muted)}>
              Web Studio is part of{" "}
              <a href="https://lmsathena.com/?utm_source=webstudio&utm_medium=guide&utm_campaign=webstudio_guides" className="underline">
                Athena LMS
              </a>
              .
            </p>
          </section>

          {related.length > 0 ? (
            <section className="mt-12">
              <h2 className="text-xl font-bold">More guides</h2>
              <ul className="mt-3 space-y-2">
                {related.map((entry) => (
                  <li key={entry!.slug}>
                    <Link to={internalPath(`/guides/${entry!.slug}`)} className={cn("underline", isDark ? "text-sky-400" : "text-blue-700")}>
                      {entry!.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </article>
      </main>
      <Footer isDark={isDark} />
    </div>
  );
}
