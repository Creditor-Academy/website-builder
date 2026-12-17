import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Menu, X, Sun, Moon, Play } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Footer from "./Footer";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/Common/BrandLogo";
import { SkipToContent } from "@/components/Common/SkipToContent";
import Loading from "@/components/Common/LoadingUI";
import { getDashboardPath, getStoredUser, validateSession } from "@/lib/authSession";
import FeaturesCards from "@/components/ui/feature-shader-cards";
import ProductVideo from "@/components/ui/productvideo";
import TemplatesScroll from "@/components/landing/TemplatesScroll";
import LandingCta from "@/components/landing/LandingCta";
import HomeBuildFaq from "@/components/landing/HomeBuildFaq";
import { pageFrameClass } from "@/components/landing/pageFrame";
import { useTheme } from "@/hooks/useTheme";
import { internalPath } from "@/seo/metadata";

const HERO_SIZES = "(min-width: 1024px) 42rem, 100vw";

/** Clean hero photograph. No type, cards, or overlays sit on the image. */
function HeroPhoto() {
  return (
    <picture>
      <source
        type="image/avif"
        srcSet="/images/hero-480.avif 480w, /images/hero-768.avif 768w"
        sizes={HERO_SIZES}
      />
      <source
        type="image/webp"
        srcSet="/images/hero-480.webp 480w, /images/hero-768.webp 768w"
        sizes={HERO_SIZES}
      />
      <img
        src="/images/hero-768.webp"
        alt="Sample website page on the Athena Web Studio canvas"
        width={768}
        height={1024}
        sizes={HERO_SIZES}
        decoding="async"
        {...({ fetchpriority: "high" } as React.ImgHTMLAttributes<HTMLImageElement>)}
        className="hero-lcp-img block h-auto w-full rounded-2xl border border-slate-200/80"
      />
    </picture>
  );
}


export default function LandingPage() {
  const navigate = useNavigate();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(() => Boolean(getStoredUser()));
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  const { setTheme, isDark } = useTheme();

  // Toggle Body Background based on Theme
  useEffect(() => {
    document.body.style.backgroundColor = isDark ? '#020617' : '#f8fafc'; // slate-950 or slate-50
  }, [isDark]);

  // If session cookie is still valid, go straight to the dashboard
  useEffect(() => {
    if (!getStoredUser()) {
      setIsCheckingSession(false);
      return;
    }
    void validateSession().then(({ valid, user }) => {
      if (valid && user) {
        navigate(getDashboardPath(user), { replace: true });
        return;
      }
      setIsCheckingSession(false);
    });
  }, [navigate]);

  if (isCheckingSession) {
    return <Loading fullScreen label="Checking session" />;
  }

  return (
    <main
      className={cn(
        "w-full overflow-x-hidden font-sans transition-colors duration-1000",
        isDark
          ? "bg-slate-950 text-slate-100 selection:bg-white/20 selection:text-white"
          : "bg-slate-50 text-slate-900 selection:bg-[#131924]/15 selection:text-black",
      )}
    >
      {/* ================= NAVBAR ================= */}
      <nav aria-label="Primary navigation" className="pointer-events-none fixed inset-x-0 top-0 z-[100] pt-3 sm:pt-6">
        <SkipToContent />
        <div className={cn(pageFrameClass, "relative")}>
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={cn(
            "pointer-events-auto flex w-full min-w-0 items-center justify-between rounded-full px-3.5 py-2.5 backdrop-blur-2xl transition-all duration-500 sm:px-6 sm:py-3",
            isDark
              ? "bg-slate-900/80 border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
              : "bg-white/90 border border-slate-200/50 shadow-[0_8px_32px_rgba(0,0,0,0.05)]"
          )}
        >
          <Link to="/" className="flex min-w-0 shrink items-center cursor-pointer group pointer-events-auto">
            <BrandLogo
              imgClassName="h-12 w-12 sm:h-14 sm:w-14 transition-transform duration-300 group-hover:scale-110"
            />
          </Link>

          <div className="hidden lg:flex items-center gap-5 text-sm font-medium xl:gap-8">
            {["Features", "Templates", "Pricing", "Resources"].map((item) => (
              <Link key={item} to={internalPath(`/${item.toLowerCase()}`)} className={cn(
                "relative group transition-colors",
                isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-900"
              )}>
                {item}
                <span className="absolute -bottom-1 left-0 w-0 h-[2px] bg-blue-500 transition-all group-hover:w-full rounded-full"></span>
              </Link>
            ))}
            <div className={cn("h-4 w-px", isDark ? "bg-slate-600/50" : "bg-slate-300")} />

            {/* Theme Toggle */}
            <button
              type="button"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className={cn("inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors", isDark ? "hover:bg-slate-800 text-slate-300" : "hover:bg-slate-200 text-slate-700")}
            >
              <AnimatePresence mode="wait">
                {isDark ? (
                  <motion.div key="sun" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}><Sun className="w-4 h-4" aria-hidden="true" /></motion.div>
                ) : (
                  <motion.div key="moon" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}><Moon className="w-4 h-4" aria-hidden="true" /></motion.div>
                )}
              </AnimatePresence>
            </button>

            <Link to="/login" className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-all active:scale-95",
              isDark ? "bg-white text-slate-950 hover:bg-slate-100" : "bg-[#0F172A] text-white hover:bg-[#1e293b]",
            )}>
              Login <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className={cn("pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full", isDark ? "text-slate-300" : "text-slate-700")}
            >
              {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              aria-controls="home-mobile-menu"
              className={cn("pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full", isDark ? "text-white" : "text-slate-900")}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
            </button>
          </div>
        </motion.div>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              id="home-mobile-menu"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={cn(
                "pointer-events-auto absolute left-0 right-0 top-[calc(100%+0.75rem)] max-h-[min(70vh,28rem)] overflow-y-auto rounded-2xl border p-4 backdrop-blur-3xl sm:rounded-3xl sm:p-6 lg:hidden",
                isDark ? "bg-slate-900/95 border-slate-700 shadow-2xl" : "bg-white/95 border-slate-200 shadow-xl"
              )}
            >
              <div className="flex flex-col gap-2">
                {["Features", "Templates", "Pricing", "Resources"].map((item) => (
                  <Link
                    key={item}
                    to={internalPath(`/${item.toLowerCase()}`)}
                    onClick={() => setIsMenuOpen(false)}
                    className={cn(
                      "rounded-xl p-3 text-base font-semibold transition-colors sm:text-lg",
                      isDark ? "text-slate-300 hover:text-white hover:bg-white/5" : "text-slate-700 hover:text-slate-900 hover:bg-slate-50"
                    )}
                  >
                    {item}
                  </Link>
                ))}
                <div className={cn("my-2 h-px w-full", isDark ? "bg-slate-800" : "bg-slate-100")} />
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className={cn(
                    "mt-1 w-full rounded-2xl py-3.5 text-center text-base font-bold sm:py-4 sm:text-lg",
                    isDark ? "bg-white text-slate-950" : "bg-slate-900 text-white",
                  )}
                >
                  Login
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </nav>

      {/* ================= HERO ================= */}
      <section
        id="main-content"
        tabIndex={-1}
        className={cn("overflow-x-hidden", isDark ? "bg-slate-950" : "bg-[#F4F7FC]")}
      >
        <div className={cn(pageFrameClass, "hero-split grid items-center gap-8 pb-6 pt-24 sm:gap-10 sm:pt-28 lg:grid-cols-2 lg:gap-14 lg:pt-32")}>
          <div className="hero-photo order-1 min-w-0 lg:order-2">
            <HeroPhoto />
          </div>
          <div className="hero-copy order-2 flex min-w-0 flex-col items-start lg:order-1">
            <h1 className={cn("w-full max-w-full", isDark ? "text-white" : "text-[#111827]")}>
              <span className="block text-[2.15rem] font-bold leading-[0.95] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
                Design.<br />Build.<br />Publish.
              </span>
              <span className={cn("mt-3 inline-block max-w-full font-['Caveat',cursive] text-[1.65rem] font-bold leading-none sm:text-4xl md:text-5xl", isDark ? "text-slate-100" : "text-[#182848]")}>
                All in one studio.
              </span>
            </h1>
            <p className={cn("mt-4 max-w-md text-[0.95rem] leading-relaxed sm:mt-5 sm:text-lg", isDark ? "text-slate-300" : "text-slate-600")}>
              Create a project, design pages on a visual canvas, and publish to a live address without writing code.
            </p>
            <div className="mt-5 flex w-full max-w-md flex-col gap-3 sm:mt-6 sm:max-w-none sm:flex-row sm:items-center">
              <Link
                to="/login"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#005EC4] to-[#0070E0] px-7 text-sm font-semibold text-white transition-shadow hover:shadow-[0_10px_25px_rgba(0,112,224,0.35)] sm:h-14 sm:w-auto"
              >
                Start Building
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to={internalPath("/features")}
                className={cn(
                  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border px-6 text-sm font-semibold transition-colors sm:w-auto",
                  isDark
                    ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                )}
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Watch quick tour
              </Link>
            </div>
          </div>
        </div>
        <div className={cn(pageFrameClass, "pb-4")}>
          <ProductVideo />
        </div>

        {/* Features — same horizontal padding as hero / pageFrame */}
        <div className={cn(pageFrameClass, "relative z-10 pb-8 sm:pb-10 lg:pb-12")}>
          <FeaturesCards isDark={isDark} />
        </div>
      </section>


      <TemplatesScroll isDark={isDark} />

      <LandingCta />

      <HomeBuildFaq isDark={isDark} />

      <Footer isDark={isDark} />
    </main>
  );
}
