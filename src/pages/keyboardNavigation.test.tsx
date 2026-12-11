/**
 * @vitest-environment happy-dom
 */
import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import type { ReactElement } from "react";

const MOTION_PROPS = new Set([
  "initial",
  "animate",
  "exit",
  "transition",
  "variants",
  "whileHover",
  "whileTap",
  "whileInView",
  "viewport",
  "layout",
  "layoutId",
]);

vi.mock("framer-motion", async () => {
  const actual = await vi.importActual<typeof import("framer-motion")>("framer-motion");
  const componentCache = new Map<string, React.ComponentType<Record<string, unknown>>>();
  const motionProxy = new Proxy(
    {},
    {
      get: (_target, tag: string) => {
        if (!componentCache.has(tag)) {
          componentCache.set(
            tag,
            React.forwardRef<HTMLElement, Record<string, unknown>>(({ children, ...props }, ref) => {
              const domProps: Record<string, unknown> = { ref };
              for (const [k, v] of Object.entries(props)) {
                if (!MOTION_PROPS.has(k)) domProps[k] = v;
              }
              return React.createElement(tag, domProps, children as React.ReactNode);
            }),
          );
        }
        return componentCache.get(tag);
      },
    },
  );
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    motion: motionProxy,
  };
});

import MarketingNav from "@/components/landing/MarketingNav";
import TemplatesScroll from "@/components/landing/TemplatesScroll";
import Index from "@/pages/Index";
import Features from "@/pages/Features";
import Templates from "@/pages/Templates";
import Resources from "@/pages/Resources";
import Pricing from "@/pages/Pricing";
import Contact from "@/pages/Contact";
import Guides from "@/pages/Guides";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import NotFound from "@/pages/NotFound";
import Login from "@/pages/Login";
import ResetPassword from "@/pages/ResetPassword";
import VerifyEmail from "@/pages/VerifyEmail";

vi.mock("@react-oauth/google", () => ({
  useGoogleLogin: () => vi.fn(),
  GoogleOAuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

function renderWithProviders(ui: ReactElement, initialEntry = "/") {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </HelmetProvider>,
  );
}

describe("Accessibility: keyboard navigation", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it.each([
    ["Home", <Index />, "/"],
    ["Features", <Features />, "/features"],
    ["Templates", <Templates />, "/templates"],
    ["Resources", <Resources />, "/resources"],
    ["Pricing", <Pricing />, "/pricing"],
    ["Contact", <Contact />, "/contact"],
    ["Guides", <Guides />, "/guides"],
    ["PrivacyPolicy", <PrivacyPolicy />, "/privacy-policy"],
    ["TermsOfService", <TermsOfService />, "/terms-of-service"],
    ["NotFound", <NotFound />, "/missing"],
    ["Login", <Login />, "/login"],
    ["ResetPassword", <ResetPassword />, "/reset-password?token=abc"],
    ["VerifyEmail", <VerifyEmail />, "/verify-email"],
  ] as const)("provides a #main-content landmark target on %s", (_name, element, route) => {
    const { container } = renderWithProviders(element, route);
    const target = container.querySelector("#main-content");
    expect(target).not.toBeNull();
    expect(target?.getAttribute("tabindex")).toBe("-1");
  });

  it("moves focus to #main-content when Skip to main content is activated", () => {
    renderWithProviders(
      <>
        <MarketingNav isDark={false} setTheme={vi.fn()} activeItem="Features" />
        <main id="main-content" tabIndex={-1}>
          <h1>Features</h1>
        </main>
      </>,
    );

    const skipLink = screen.getByRole("link", { name: /skip to main content/i });
    expect(skipLink).toHaveAttribute("href", "#main-content");
    fireEvent.click(skipLink);
    expect(document.activeElement?.id).toBe("main-content");
  });

  it("closes MarketingNav mobile drawer on Escape and restores focus to menu toggle button", async () => {
    renderWithProviders(<MarketingNav isDark={false} setTheme={vi.fn()} activeItem="Pricing" />);

    const pricingLinks = screen.getAllByRole("link", { name: "Pricing" });
    expect(pricingLinks[0]).toHaveAttribute("aria-current", "page");

    const toggle = screen.getByRole("button", { name: /open menu/i });
    expect(toggle).toHaveAttribute("aria-controls", "marketing-mobile-menu");
    fireEvent.click(toggle);

    expect(screen.getByRole("button", { name: /close menu/i })).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(window, { key: "Escape" });

    await waitFor(() => {
      const reopenedToggle = screen.getByRole("button", { name: /open menu/i });
      expect(reopenedToggle).toHaveAttribute("aria-expanded", "false");
      expect(document.activeElement).toBe(reopenedToggle);
    });
  });

  it("scopes TemplatesScroll arrow navigation to carousel and tabs instead of global window", () => {
    renderWithProviders(
      <>
        <input aria-label="Outside search" />
        <TemplatesScroll isDark={false} />
      </>,
    );

    const input = screen.getByLabelText("Outside search");
    const tabs = screen.getAllByRole("tab");
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");

    // Arrow key outside the carousel must not hijack navigation
    input.focus();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getAllByRole("tab")[2]).toHaveAttribute("aria-selected", "true");

    // Arrow key inside the carousel region changes slide
    const region = screen.getByRole("region", { name: /template showcase/i });
    region.focus();
    fireEvent.keyDown(region, { key: "ArrowRight" });
    expect(screen.getAllByRole("tab")[3]).toHaveAttribute("aria-selected", "true");

    // Arrow key inside tablist updates slide and moves focus
    const activeTab = screen.getAllByRole("tab")[3];
    activeTab.focus();
    fireEvent.keyDown(activeTab, { key: "ArrowLeft" });
    expect(screen.getAllByRole("tab")[2]).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(screen.getAllByRole("tab")[2]);
  });

  it("provides focus-visible card CTA visibility and aria-pressed filters on Templates", () => {
    renderWithProviders(<Templates />, "/templates");

    const allButton = screen.getByRole("button", { name: "All" });
    expect(allButton).toHaveAttribute("aria-pressed", "true");

    const businessButton = screen.getByRole("button", { name: "Business" });
    fireEvent.click(businessButton);
    expect(businessButton).toHaveAttribute("aria-pressed", "true");
    expect(allButton).toHaveAttribute("aria-pressed", "false");

    const ctaButtons = screen.getAllByRole("button", { name: /start with this/i });
    expect(ctaButtons[0].parentElement?.className).toContain("group-focus-within/card:opacity-100");
  });

  it("uses keyboard buttons for Pricing Monthly/Annual billing controls and accessible FAQ accordions", () => {
    renderWithProviders(<Pricing />, "/pricing");

    const monthlyBtn = screen.getByRole("button", { name: /monthly billing/i });
    const annualBtn = screen.getByRole("button", { name: /annual billing/i });
    expect(annualBtn).toHaveAttribute("aria-pressed", "true");
    expect(monthlyBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(monthlyBtn);
    expect(monthlyBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("switch", { name: /toggle annual billing/i })).toHaveAttribute("aria-checked", "false");

    const compareBtn = screen.getByRole("button", { name: /compare all plan features/i });
    expect(compareBtn).toHaveAttribute("aria-controls", "plan-comparison-table");
    expect(compareBtn).toHaveAttribute("aria-expanded", "false");
  });

  it("opens Login forgot-password dialog with ARIA semantics and closes on Escape", async () => {
    renderWithProviders(<Login />, "/login");

    const forgotTriggers = screen.getAllByRole("button", { name: /forgot password\?/i });
    fireEvent.click(forgotTriggers[0]);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
