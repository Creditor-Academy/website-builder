import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  HelpCircle,
  Mail,
  RefreshCw,
  Search,
  Send,
  Users,
} from "lucide-react";
import MarketingNav from "@/components/landing/MarketingNav";
import Footer from "./Footer";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { API_BASE_URL } from "@/api/client";
import { BUILDER_STORAGE_NAME, builderStorageKey, getStoredUserId } from "@/lib/builderStorage";
import { DashboardPageShell } from "@/components/dashboard/DashboardPageShell";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "start-site",
    question: "How do I start a new website?",
    answer:
      "Go to Templates in your dashboard, pick a design you like, and click Use Template to open it in the editor. You can also start from a blank canvas.",
  },
  {
    id: "edit-elements",
    question: "How do I edit text, images, or buttons?",
    answer:
      "Click any element on the canvas to edit it directly or adjust its settings in the toolbar. To swap an image, select it and choose a file from Assets.",
  },
  {
    id: "publish-blocked",
    question: "Why won't my site publish?",
    answer:
      "Every button and link inside a page section needs a real destination instead of \"#\". Open Publish, click Fix Placeholder Links if prompted, and try publishing again.",
  },
  {
    id: "unpublish-site",
    question: "How do I unpublish a live website?",
    answer:
      "Open Publish in the editor toolbar and click Unpublish. Confirm to take the site offline—your pages and settings stay saved as a draft.",
  },
  {
    id: "undo-asset",
    question: "Can I undo deleting an asset?",
    answer:
      "Yes. After confirming an asset deletion in Assets or the editor's Asset Library, click Undo in the notification that appears to restore it.",
  },
  {
    id: "custom-domain",
    question: "How do I connect a custom domain?",
    answer:
      "Open Publish (or Deployment in your dashboard), go to the Custom Domain tab, enter your domain name, and follow the DNS instructions shown on screen.",
  },
  {
    id: "form-messages",
    question: "Where do form submissions go?",
    answer:
      "Messages submitted through contact or newsletter forms on your published site appear under Messages in your dashboard.",
  },
];

const SUPPORT_TOPICS = [
  "Getting Started",
  "Editor & Templates",
  "Assets & Media",
  "Publishing & Domains",
  "Account & Billing",
  "Report a Bug",
  "Other",
];

function getWebsiteIdFromBuilderStorage(): string {
  try {
    const key = builderStorageKey(getStoredUserId());
    const raw = localStorage.getItem(key) || localStorage.getItem(BUILDER_STORAGE_NAME);
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    const activeId = parsed?.state?.activeWebsiteId;
    return typeof activeId === "string" ? activeId : "";
  } catch {
    return "";
  }
}

export default function Help({ embedded = false }: { embedded?: boolean }) {
  const [searchParams] = useSearchParams();
  const { setTheme, isDark: themeIsDark } = useTheme();
  const isDark = embedded ? false : themeIsDark;

  const [searchQuery, setSearchQuery] = useState("");
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const [websiteId, setWebsiteId] = useState<string>(searchParams.get("websiteId") || "");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(SUPPORT_TOPICS[0]);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [message, setMessage] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const communityUrl = import.meta.env.VITE_COMMUNITY_URL || "/guides";
  const isExternalCommunity = /^https?:\/\//i.test(communityUrl);
  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "hello@webstudio.lmsathena.com";

  useEffect(() => {
    if (embedded) return;
    document.body.style.backgroundColor = isDark ? "#020617" : "#f8fafc";
  }, [embedded, isDark]);

  useEffect(() => {
    const paramWebsiteId = searchParams.get("websiteId");
    if (paramWebsiteId) {
      setWebsiteId(paramWebsiteId);
      return;
    }

    if (!embedded && !localStorage.getItem("user")) return;

    axios
      .get(`${API_BASE_URL}/websites`, { withCredentials: true })
      .then((res) => {
        const websites = res?.data?.websites || [];
        if (Array.isArray(websites) && websites.length > 0) {
          setWebsiteId(websites[0].id);
        }
      })
      .catch(() => {
        // Keep form usable; fallback handling runs on submit.
      });
  }, [searchParams, embedded]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const submitSupportRequest = async () => {
    setFieldError(null);
    setNetworkError(null);
    setIsSent(false);

    if (!name.trim()) {
      setFieldError("Please enter your name.");
      return;
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFieldError("Please enter a valid email address.");
      return;
    }
    if (!message.trim()) {
      setFieldError("Please enter a message before sending.");
      return;
    }

    const resolvedWebsiteId = websiteId || getWebsiteIdFromBuilderStorage();
    const formattedMessage = websiteUrl.trim()
      ? `Website: ${websiteUrl.trim()}\n\n${message.trim()}`
      : message.trim();

    if (!resolvedWebsiteId) {
      const subject = encodeURIComponent(`[Web Studio Support - ${topic}] ${name.trim()}`);
      const body = encodeURIComponent(
        `Name: ${name.trim()}\nEmail: ${trimmedEmail}\nTopic: ${topic}${
          websiteUrl.trim() ? `\nWebsite: ${websiteUrl.trim()}` : ""
        }\n\n${message.trim()}`
      );
      window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
      setIsSent(true);
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.post(
        `${API_BASE_URL}/forms/submit`,
        {
          website_id: resolvedWebsiteId,
          form_name: "support",
          data: {
            name: name.trim(),
            email: trimmedEmail,
            subject: `[Support] ${topic}`,
            message: formattedMessage,
          },
        },
        { withCredentials: false }
      );

      setName("");
      setEmail("");
      setTopic(SUPPORT_TOPICS[0]);
      setWebsiteUrl("");
      setMessage("");
      setIsSent(true);
    } catch (error: any) {
      setNetworkError(
        error?.response?.data?.message ||
          "Something went wrong while sending your request. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitSupportRequest();
  };

  const inputClass = cn(
    "w-full rounded-xl border px-4 py-3 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40",
    isDark
      ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-400"
      : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
  );

  const labelClass = cn(
    "mb-1.5 block text-sm font-semibold",
    isDark ? "text-slate-200" : "text-slate-800"
  );

  const helpContent = (
    <div className={embedded ? "space-y-8" : "mx-auto max-w-6xl px-6 pb-24 pt-28 md:pt-36"}>
      {/* Header */}
      <header className={embedded ? "max-w-3xl" : "mx-auto mb-14 max-w-3xl text-center"}>
        {!embedded && (
          <>
            <div
              className={cn(
                "mb-4 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold",
                isDark
                  ? "border-blue-500/30 bg-blue-500/10 text-blue-300"
                  : "border-blue-200 bg-blue-50 text-blue-700"
              )}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Athena Web Studio Support</span>
            </div>
            <h1
              className={cn(
                "text-4xl font-bold tracking-tight md:text-5xl",
                isDark ? "text-white" : "text-slate-900"
              )}
            >
              Help Center
            </h1>
            <p
              className={cn(
                "mt-4 text-base leading-relaxed md:text-lg",
                isDark ? "text-slate-300" : "text-slate-600"
              )}
            >
              Find quick answers for building, editing, and publishing your website, or send us a
              message if you need a hand.
            </p>
          </>
        )}

        {/* Search box */}
        <div className={cn("relative max-w-xl", embedded ? "mt-2" : "mx-auto mt-8")}>
          <label htmlFor="help-search" className="sr-only">
            Search help topics
          </label>
          <Search
            className={cn(
              "pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2",
              isDark ? "text-slate-400" : "text-slate-500"
            )}
            aria-hidden="true"
          />
          <input
            id="help-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search help topics..."
            className={cn(inputClass, "pl-11")}
          />
        </div>
      </header>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left column: FAQ + Community */}
          <div className="space-y-8 lg:col-span-6">
            <section aria-labelledby="faq-heading">
              <h2
                id="faq-heading"
                className={cn(
                  "mb-4 text-2xl font-bold tracking-tight",
                  isDark ? "text-white" : "text-slate-900"
                )}
              >
                Frequently Asked Questions
              </h2>

              {filteredFaqs.length === 0 ? (
                <div
                  className={cn(
                    "rounded-2xl border p-6 text-center",
                    isDark ? "border-slate-800 bg-slate-900/60" : "border-slate-200 bg-white"
                  )}
                >
                  <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>
                    No matching help topics found.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="mt-3 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredFaqs.map((item) => {
                    const isOpen = openFaqId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "rounded-2xl border transition-colors",
                          isDark
                            ? "border-slate-800 bg-slate-900/60"
                            : "border-slate-200 bg-white shadow-sm"
                        )}
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={`faq-panel-${item.id}`}
                          onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                        >
                          <span
                            className={cn(
                              "text-sm font-semibold md:text-base",
                              isDark ? "text-white" : "text-slate-900"
                            )}
                          >
                            {item.question}
                          </span>
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 shrink-0 transition-transform",
                              isOpen ? "rotate-180" : "",
                              isDark ? "text-slate-400" : "text-slate-500"
                            )}
                            aria-hidden="true"
                          />
                        </button>
                        {isOpen && (
                          <div
                            id={`faq-panel-${item.id}`}
                            className={cn(
                              "border-t px-5 pb-4 pt-3 text-sm leading-relaxed",
                              isDark
                                ? "border-slate-800 text-slate-300"
                                : "border-slate-100 text-slate-600"
                            )}
                          >
                            {item.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Community card */}
            <section
              aria-labelledby="community-heading"
              className={cn(
                "rounded-2xl border p-6",
                isDark
                  ? "border-slate-800 bg-slate-900/60"
                  : "border-slate-200 bg-white shadow-sm"
              )}
            >
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                    isDark ? "bg-blue-500/15 text-blue-400" : "bg-blue-50 text-blue-700"
                  )}
                >
                  <Users className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="flex-1">
                  <h2
                    id="community-heading"
                    className={cn(
                      "text-lg font-bold",
                      isDark ? "text-white" : "text-slate-900"
                    )}
                  >
                    Join the Community
                  </h2>
                  <p
                    className={cn(
                      "mt-1 text-sm leading-relaxed",
                      isDark ? "text-slate-300" : "text-slate-600"
                    )}
                  >
                    Share tips, ask questions, and see what others are building with Athena Web
                    Studio.
                  </p>
                  <div className="mt-4">
                    {isExternalCommunity ? (
                      <a
                        href={communityUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                      >
                        <span>Visit Community</span>
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        to={communityUrl}
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                      >
                        <span>Visit Community</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right column: Email Support Form */}
          <section
            aria-labelledby="support-heading"
            className={cn(
              "rounded-3xl border p-6 md:p-8 lg:col-span-6",
              isDark
                ? "border-slate-800 bg-slate-900/60"
                : "border-slate-200 bg-white shadow-sm"
            )}
          >
            <div className="mb-6 flex items-start gap-3">
              <div
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                  isDark ? "bg-blue-500/15 text-blue-400" : "bg-blue-50 text-blue-700"
                )}
              >
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="support-heading"
                  className={cn(
                    "text-2xl font-bold tracking-tight",
                    isDark ? "text-white" : "text-slate-900"
                  )}
                >
                  Email Support
                </h2>
                <p
                  className={cn(
                    "mt-1 text-sm",
                    isDark ? "text-slate-300" : "text-slate-600"
                  )}
                >
                  Can&apos;t find what you need? Send our team a message and we&apos;ll reply by
                  email.
                </p>
              </div>
            </div>

            {isSent && (
              <div
                role="status"
                className={cn(
                  "mb-6 flex items-start gap-3 rounded-xl border p-4",
                  isDark
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-emerald-200 bg-emerald-50 text-emerald-900"
                )}
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">Message sent</p>
                  <p className="mt-0.5 text-sm">
                    Thanks for reaching out. We&apos;ve received your request and will reply to your
                    email soon.
                  </p>
                </div>
              </div>
            )}

            {fieldError && (
              <div
                role="alert"
                className={cn(
                  "mb-6 flex items-start gap-3 rounded-xl border p-4",
                  isDark
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                )}
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" aria-hidden="true" />
                <p className="text-sm font-medium">{fieldError}</p>
              </div>
            )}

            {networkError && (
              <div
                role="alert"
                className={cn(
                  "mb-6 rounded-xl border p-4",
                  isDark
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                )}
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">Could not send your message</p>
                    <p className="mt-0.5 text-sm">{networkError}</p>
                    <button
                      type="button"
                      onClick={() => void submitSupportRequest()}
                      disabled={isSubmitting}
                      className={cn(
                        "mt-3 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                        isDark
                          ? "border-rose-400/40 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30"
                          : "border-rose-300 bg-white text-rose-800 hover:bg-rose-100"
                      )}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Try Again</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="support-name" className={labelClass}>
                  Your Name
                </label>
                <input
                  id="support-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="support-email" className={labelClass}>
                  Email Address
                </label>
                <input
                  id="support-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="support-topic" className={labelClass}>
                  Topic
                </label>
                <select
                  id="support-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className={inputClass}
                >
                  {SUPPORT_TOPICS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="support-website" className={labelClass}>
                  Website Name or URL (optional)
                </label>
                <input
                  id="support-website"
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="e.g. my-site.webstudio.lmsathena.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="support-message" className={labelClass}>
                  How can we help?
                </label>
                <textarea
                  id="support-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe what you were trying to do and any message you saw on screen..."
                  required
                  className={cn(inputClass, "resize-y")}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{isSubmitting ? "Sending..." : "Send Message"}</span>
              </button>
            </form>
          </section>
        </div>
    </div>
  );

  if (embedded) {
    return (
      <DashboardPageShell
        title="Help Center"
        description="Find quick answers for building, editing, and publishing your website, or send us a message if you need a hand."
        pageLabel="Help"
        basePath="/dashboard"
      >
        {helpContent}
      </DashboardPageShell>
    );
  }

  return (
    <div
      className={cn(
        "min-h-screen w-full transition-colors duration-300",
        isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"
      )}
    >
      <MarketingNav isDark={isDark} setTheme={setTheme} />

      <main id="main-content" tabIndex={-1}>
        {helpContent}
      </main>

      <Footer isDark={isDark} />
    </div>
  );
}
