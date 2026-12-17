import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import MarketingNav from "@/components/landing/MarketingNav";
import { pageFrameClass } from "@/components/landing/pageFrame";
import { useTheme } from "@/hooks/useTheme";
import { internalPath } from "@/seo/metadata";
import { RouteHeading } from "@/seo/RouteHeading";
import Footer from "./Footer";

/** Site header and footer used by Features, around an existing editor demo. */
export default function EditorDemoFrame({ path, children }: { path: string; children: ReactNode }) {
  const { setTheme, isDark } = useTheme();
  return (
    <div className={cn("min-h-screen w-full", isDark ? "bg-slate-950 text-slate-100" : "bg-[#f8fafc] text-slate-900")}>
      <MarketingNav isDark={isDark} setTheme={setTheme} />
      <main id="main-content" tabIndex={-1} className="w-full pt-24">
        <RouteHeading path={path} />
        <p className={cn(pageFrameClass, "pb-4 text-sm", isDark ? "text-slate-300" : "text-slate-700")}>
          <Link className="font-semibold underline" to={internalPath("/features")}>
            Features
          </Link>
          {" · "}
          <Link className="font-semibold underline" to={internalPath("/pricing")}>
            Pricing
          </Link>
        </p>
        {children}
      </main>
      <Footer isDark={isDark} />
    </div>
  );
}
