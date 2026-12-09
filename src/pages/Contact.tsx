import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Mail, 
  Send, 
  CheckCircle2, 
  Sun, 
  Moon, 
  Menu, 
  X,
  ArrowRight,
  MessageSquare,
  Clock,
  Globe
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/Common/BrandLogo";
import Footer from "./Footer";
import { internalPath } from "@/seo/metadata";
import contactApi from "@/api/contact";
import { API_BASE_URL } from "@/api/client";
import axios from "axios";
import { useTheme } from "@/hooks/useTheme";
import { BUILDER_STORAGE_NAME, builderStorageKey, getStoredUserId } from "@/lib/builderStorage";

export default function Contact() {
  const [searchParams] = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { theme, setTheme, isDark } = useTheme();
  const [websiteId, setWebsiteId] = useState<string>(searchParams.get("websiteId") || "");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "General Inquiry",
    message: "",
  });

  const getWebsiteIdFromBuilderStorage = () => {
    try {
      const key = builderStorageKey(getStoredUserId());
      const raw = localStorage.getItem(key) || localStorage.getItem(BUILDER_STORAGE_NAME);
      if (!raw) return '';
      const parsed = JSON.parse(raw);
      const activeId = parsed?.state?.activeWebsiteId;
      return typeof activeId === 'string' ? activeId : '';
    } catch {
      return '';
    }
  };

  useEffect(() => {
    document.body.style.backgroundColor = isDark ? '#020617' : '#f8fafc';
  }, [isDark]);

  useEffect(() => {
    const paramWebsiteId = searchParams.get("websiteId");
    if (paramWebsiteId) {
      setWebsiteId(paramWebsiteId);
      return;
    }

    const user = localStorage.getItem("user");
    if (!user) return;

    // Use raw axios to avoid the shared interceptor redirecting to /login on 401
    axios.get(`${API_BASE_URL}/websites`, { withCredentials: true })
      .then((res) => {
        const websites = res?.data?.websites || [];
        if (Array.isArray(websites) && websites.length > 0) {
          setWebsiteId(websites[0].id);
        }
      })
      .catch(() => {
        // Keep form usable; validation on submit will explain if website is missing.
      });
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setSubmitError("Please fill all required fields.");
      return;
    }

    setIsSubmitting(true);

    try {
      let resolvedWebsiteId = websiteId;

      if (!resolvedWebsiteId) {
        resolvedWebsiteId = getWebsiteIdFromBuilderStorage();
      }

      if (!resolvedWebsiteId) {
        throw new Error('Unable to submit. Please try again from your website or pass ?websiteId= in the URL.');
      }

      await contactApi.submitContactForm({
        websiteId: resolvedWebsiteId,
        name: formData.name.trim(),
        email: formData.email.trim(),
        subject: formData.subject,
        message: formData.message.trim(),
      });

      setFormData({
        name: "",
        email: "",
        subject: "General Inquiry",
        message: "",
      });
      setIsSubmitting(false);
      setIsSent(true);
      setTimeout(() => setIsSent(false), 5000);
    } catch (error: any) {
      setIsSubmitting(false);
      setSubmitError(error?.response?.data?.message || error?.message || "Failed to send message. Please try again.");
    }
  };

  const contactMethods = [
    { 
      icon: <Mail className="w-6 h-6" />, 
      title: "Email Us", 
      value: "hello@webstudio.lmsathena.com",
      description: "Send your questions or project inquiries directly to our team.",
      color: "indigo"
    },
    { 
      icon: <Globe className="w-6 h-6" />, 
      title: "Platform", 
      value: "webstudio.lmsathena.com",
      description: "Explore templates, canvas features, and publishing workflows.",
      color: "blue"
    },
    { 
      icon: <Clock className="w-6 h-6" />, 
      title: "Support Hours", 
      value: "Monday – Friday",
      description: "Our team reviews incoming inquiries during business hours.",
      color: "purple"
    }
  ];

  return (
    <main className={cn(
      "w-full min-h-screen transition-colors duration-1000 selection:bg-blue-500/30 relative overflow-hidden",
      isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-800"
    )}>
      {/* BACKGROUND IMAGE OVERLAY */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className={cn("absolute inset-0 bg-gradient-to-b opacity-40", isDark ? "from-slate-950 via-slate-950/20 to-slate-950" : "from-slate-50 via-slate-50/20 to-slate-50")} />
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.1),transparent_50%)]" />
      </div>

      {/* ================= NAVBAR ================= */}
      <nav className="fixed top-0 w-full z-[100] px-6 py-6 flex justify-center pointer-events-none">
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className={cn(
            "w-full max-w-6xl pointer-events-auto backdrop-blur-2xl rounded-full px-6 py-3 flex items-center justify-between border transition-all duration-500",
            isDark
              ? "bg-slate-900/60 border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
              : "bg-white/60 border-slate-200/50 shadow-[0_8px_32px_rgba(0,0,0,0.05)]"
          )}
        >
          <Link to="/" className="flex min-h-11 min-w-11 items-center cursor-pointer group">
            <BrandLogo
              imgClassName="h-8 w-8 transition-transform duration-300 group-hover:scale-110"
            />
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium">
            {["Features", "Templates", "Resources"].map((item) => (
              <Link key={item} to={internalPath(`/${item.toLowerCase()}`)} className={cn(
                "relative group inline-flex min-h-11 items-center transition-colors",
                isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-900"
              )}>
                {item}
                <span className="absolute bottom-2 left-0 w-0 h-[2px] bg-blue-500 transition-all group-hover:w-full rounded-full"></span>
              </Link>
            ))}
            <div className={cn("h-4 w-px", isDark ? "bg-slate-600/50" : "bg-slate-300")} />

            <button
              type="button"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className={cn("inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors", isDark ? "hover:bg-slate-800 text-slate-300" : "hover:bg-slate-200 text-slate-700")}
            >
              {isDark ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
            </button>

            <Link to="/login" className={cn("inline-flex min-h-11 items-center", isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-900")}>Log in</Link>
          </div>

          <button
            type="button"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-full pointer-events-auto"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </motion.div>


        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={cn(
                "absolute top-24 left-6 right-6 p-6 rounded-3xl border backdrop-blur-3xl md:hidden pointer-events-auto",
                isDark ? "bg-slate-900/90 border-slate-700 shadow-2xl" : "bg-white/90 border-slate-200 shadow-xl"
              )}
            >
              <div className="flex flex-col gap-4">
                {["Features", "Templates", "Resources"].map((item) => (
                  <Link
                    key={item}
                    to={internalPath(`/${item.toLowerCase()}`)}
                    onClick={() => setIsMenuOpen(false)}
                    className={cn(
                      "text-lg font-semibold p-2 rounded-xl transition-colors",
                      isDark ? "text-slate-300 hover:text-white hover:bg-white/5" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    )}
                  >
                    {item}
                  </Link>
                ))}
                <div className={cn("h-px w-full my-2", isDark ? "bg-slate-800" : "bg-slate-100")} />
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className={cn("text-lg font-semibold p-2", isDark ? "text-slate-300" : "text-slate-600")}
                >Log in</Link>
                <button
                  onClick={() => setTheme(isDark ? 'light' : 'dark')}
                  className={cn("mt-2 py-4 rounded-2xl text-center font-bold text-lg border",
                    isDark ? "border-slate-700 text-white hover:bg-slate-800" : "border-slate-200 text-slate-900 hover:bg-slate-50"
                  )}
                >
                  {isDark ? 'Light Mode' : 'Dark Mode'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <section className="relative pt-32 md:pt-48 pb-32 px-6 overflow-hidden">
        {/* Animated Background Orbs */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            animate={{ 
              scale: [1, 1.2, 1],
              opacity: [0.1, 0.2, 0.1],
              x: [0, 50, 0],
              y: [0, -30, 0]
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className={cn("absolute -top-20 -right-20 w-[600px] h-[600px] rounded-full blur-[120px]", isDark ? "bg-blue-600/20" : "bg-blue-400/20")}
          />
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-20">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("font-bold text-5xl md:text-7xl tracking-tighter uppercase mb-6", isDark ? "text-blue-400" : "text-blue-700")}
            >
              Get in touch
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className={cn("text-xl md:text-2xl max-w-2xl mx-auto leading-relaxed", isDark ? "text-slate-300" : "text-slate-600")}
            >
              Have a question or a project in mind? Our team is ready to help you turn your vision into reality.
            </motion.p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
            {/* LEFT: INFO & CONTACT CARDS */}
            <div className="lg:col-span-5 space-y-8">
              {contactMethods.map((method, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  viewport={{ once: true }}
                  whileHover={{ x: 10 }}
                  className={cn(
                    "p-8 rounded-[2.5rem] border transition-all duration-300",
                    isDark 
                      ? "bg-slate-900/50 border-white/5 hover:border-blue-500/30 hover:bg-slate-900/80 shadow-2xl shadow-black/20" 
                      : "bg-white border-slate-200 hover:border-blue-500/30 hover:shadow-xl shadow-lg shadow-slate-200/50"
                  )}
                >
                  <div className={cn(
                    "w-14 h-14 rounded-2xl flex items-center justify-center mb-6",
                    isDark ? "bg-blue-500/10 text-blue-400" : "bg-blue-50 text-blue-700"
                  )}>
                    {method.icon}
                  </div>
                  <h3 className={cn("text-2xl font-black mb-2", isDark ? "text-white" : "text-slate-900")}>{method.title}</h3>
                  <p className={cn("text-lg font-bold mb-2", isDark ? "text-blue-400" : "text-blue-700")}>{method.value}</p>
                  <p className={cn("font-medium", isDark ? "text-slate-300" : "text-slate-600")}>{method.description}</p>
                </motion.div>
              ))}


            </div>

            {/* RIGHT: CONTACT FORM */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className={cn(
                "lg:col-span-7 p-10 md:p-16 rounded-[4rem] border relative overflow-hidden",
                isDark 
                  ? "bg-slate-900/40 border-white/5 backdrop-blur-3xl shadow-2xl" 
                  : "bg-white border-slate-200 shadow-2xl"
              )}
            >
              <div className="absolute top-0 right-0 p-12 opacity-5">
                <MessageSquare className="w-64 h-64 text-blue-500" />
              </div>

              <div className="relative z-10 mb-12">
                <h2 className={cn("text-4xl md:text-5xl font-black mb-4", isDark ? "text-white" : "text-slate-900")}>Send a Message</h2>
                <div className="flex items-center gap-4 text-sm font-bold">
                  <div className={cn("flex items-center gap-1.5", isDark ? "text-emerald-400" : "text-emerald-700")}>
                    <div className={cn("w-2 h-2 rounded-full animate-pulse", isDark ? "bg-emerald-400" : "bg-emerald-700")} aria-hidden="true" />
                    Support Form
                  </div>
                  <div className={cn("h-4 w-px", isDark ? "bg-slate-700" : "bg-slate-200")} />
                  <div className={isDark ? "text-slate-300" : "text-slate-600"}>We'll get back to you as soon as possible</div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="relative z-10 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label htmlFor="contact-name" className={cn("text-sm font-black uppercase tracking-widest ml-1 block", isDark ? "text-slate-300" : "text-slate-700")}>Full Name</label>
                    <input 
                      id="contact-name"
                      type="text" 
                      placeholder="John Doe" 
                      value={formData.name}
                      onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                      required
                      disabled={isSubmitting}
                      className={cn(
                        "w-full h-16 px-8 rounded-2xl border-2 outline-none transition-all font-bold text-lg",
                        isDark 
                          ? "bg-slate-950/50 border-white/5 focus:border-blue-500/50 text-white placeholder:text-slate-400" 
                          : "bg-slate-50 border-transparent focus:border-blue-500 text-slate-900 placeholder:text-slate-500"
                      )}
                    />
                  </div>
                  <div className="space-y-3">
                    <label htmlFor="contact-email" className={cn("text-sm font-black uppercase tracking-widest ml-1 block", isDark ? "text-slate-300" : "text-slate-700")}>Email Address</label>
                    <input 
                      id="contact-email"
                      type="email" 
                      placeholder="john@example.com" 
                      value={formData.email}
                      onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                      required
                      disabled={isSubmitting}
                      className={cn(
                        "w-full h-16 px-8 rounded-2xl border-2 outline-none transition-all font-bold text-lg",
                        isDark 
                          ? "bg-slate-950/50 border-white/5 focus:border-blue-500/50 text-white placeholder:text-slate-400" 
                          : "bg-slate-50 border-transparent focus:border-blue-500 text-slate-900 placeholder:text-slate-500"
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label htmlFor="contact-subject" className={cn("text-sm font-black uppercase tracking-widest ml-1 block", isDark ? "text-slate-300" : "text-slate-700")}>How can we help?</label>
                  <select 
                    id="contact-subject"
                    value={formData.subject}
                    onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
                    disabled={isSubmitting}
                    className={cn(
                      "w-full h-16 px-8 rounded-2xl border-2 outline-none transition-all font-bold text-lg appearance-none",
                      isDark 
                        ? "bg-slate-950/50 border-white/5 focus:border-blue-500/50 text-white" 
                        : "bg-slate-50 border-transparent focus:border-blue-500 text-slate-900"
                    )}
                  >
                    <option>General Inquiry</option>
                    <option>Technical Support</option>
                    <option>Partnership</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="space-y-3">
                  <label htmlFor="contact-message" className={cn("text-sm font-black uppercase tracking-widest ml-1 block", isDark ? "text-slate-300" : "text-slate-700")}>Message</label>
                  <textarea 
                    id="contact-message"
                    rows={6}
                    placeholder="Tell us about your project..." 
                    value={formData.message}
                    onChange={(e) => setFormData((prev) => ({ ...prev, message: e.target.value }))}
                    required
                    disabled={isSubmitting}
                    className={cn(
                      "w-full p-8 rounded-3xl border-2 outline-none transition-all font-bold text-lg resize-none",
                      isDark 
                        ? "bg-slate-950/50 border-white/5 focus:border-blue-500/50 text-white placeholder:text-slate-400" 
                        : "bg-slate-50 border-transparent focus:border-blue-500 text-slate-900 placeholder:text-slate-500"
                    )}
                  />
                </div>

                {submitError && (
                  <p className={cn("text-sm font-semibold", isDark ? "text-rose-400" : "text-rose-600")}>
                    {submitError}
                  </p>
                )}

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={isSubmitting || isSent}
                  className={cn(
                    "w-full h-20 rounded-3xl font-black text-xl flex items-center justify-center gap-3 transition-all relative overflow-hidden group/button-contact shadow-2xl",
                    isSent 
                      ? "bg-green-500 text-white" 
                      : (isDark ? "bg-white text-slate-950 hover:bg-blue-50" : "bg-slate-900 text-white hover:bg-blue-600")
                  )}
                >
                  <AnimatePresence mode="wait">
                    {isSubmitting ? (
                      <motion.div
                        key="submitting"
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                        className="w-6 h-6 border-4 border-slate-950/20 border-t-slate-950 rounded-full"
                      />
                    ) : isSent ? (
                      <motion.span key="sent" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-2">
                        <CheckCircle2 className="w-6 h-6" /> Message Sent
                      </motion.span>
                    ) : (
                      <motion.span key="default" className="flex items-center gap-2">
                        Send Message <ArrowRight className="w-6 h-6 group-hover/button-contact:translate-x-1 transition-transform" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </form>
            </motion.div>
          </div>
        </div>
      </section>

      <Footer isDark={isDark} />
    </main>
  );
}
