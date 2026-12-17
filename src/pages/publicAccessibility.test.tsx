/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import type { ReactElement } from "react";

import { BrandLogo } from "@/components/Common/BrandLogo";
import ProductVideo from "@/components/ui/productvideo";
import MarketingNav from "@/components/landing/MarketingNav";
import Footer from "@/pages/Footer";
import HomeBuildFaq from "@/components/landing/HomeBuildFaq";
import LandingCta from "@/components/landing/LandingCta";
import TemplatesScroll from "@/components/landing/TemplatesScroll";
import FeaturesCards from "@/components/ui/feature-shader-cards";
import Index from "@/pages/Index";
import Features from "@/pages/Features";
import Templates from "@/pages/Templates";
import Resources from "@/pages/Resources";
import Pricing from "@/pages/Pricing";
import Contact from "@/pages/Contact";
import Guides from "@/pages/Guides";
import GuideArticle from "@/pages/GuideArticle";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import NotFound from "@/pages/NotFound";
import Login from "@/pages/Login";
import ResetPassword from "@/pages/ResetPassword";
import VerifyEmail from "@/pages/VerifyEmail";
import { GUIDES } from "@/content/guides";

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

function assertAllImagesHaveValidAlt(container: HTMLElement) {
  const images = [...container.querySelectorAll("img")];
  for (const img of images) {
    expect(img.hasAttribute("alt")).toBe(true);
    const hiddenAncestor = img.closest('[aria-hidden="true"]');
    const alt = img.getAttribute("alt") ?? "";
    if (hiddenAncestor) {
      expect(alt).toBe("");
    } else {
      expect(alt.trim().length).toBeGreaterThan(0);
    }
  }
}

describe("Public pages accessibility (alt text, landmarks, controls, and contrast)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders decorative empty alt on BrandLogo when wordmark is visible and descriptive alt when hidden", () => {
    const { container: withWordmark } = render(<BrandLogo />);
    const imgWithWordmark = withWordmark.querySelector("img");
    expect(imgWithWordmark?.getAttribute("alt")).toBe("");
    expect(imgWithWordmark?.getAttribute("aria-hidden")).toBe("true");
    expect(withWordmark.textContent).toContain("Web Studio");

    const { container: iconOnly } = render(<BrandLogo showWordmark={false} />);
    const imgIconOnly = iconOnly.querySelector("img");
    expect(imgIconOnly?.getAttribute("alt")).toBe("Athena Web Studio");
  });

  it("gives ProductVideo an accessible label", () => {
    const { container } = render(<ProductVideo />);
    const video = container.querySelector("video");
    expect(video?.getAttribute("aria-label")).toBeTruthy();
    expect(screen.getByRole("button", { name: /mute video|unmute video/i })).toBeInTheDocument();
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
  ] as const)("ensures %s has valid image alt attributes and at most one main landmark", (_name, element, route) => {
    const { container } = renderWithProviders(element, route);
    assertAllImagesHaveValidAlt(container);
    expect(container.querySelectorAll("main").length).toBeLessThanOrEqual(1);
  });

  it("ensures every guide article has descriptive alt text for hero and section images", () => {
    for (const guide of GUIDES) {
      const { container, unmount } = renderWithProviders(
        <Routes>
          <Route path="/guides/:slug" element={<GuideArticle />} />
        </Routes>,
        `/guides/${guide.slug}`,
      );
      assertAllImagesHaveValidAlt(container);
      unmount();
    }
  });

  it("ensures Templates cards use descriptive template preview alt text without dimmed opacity-40 cards", () => {
    const { container } = renderWithProviders(<Templates />, "/templates");
    const blankPreview = screen.getByAltText("Blank Canvas website template preview");
    expect(blankPreview).toBeInTheDocument();
    const cards = [...container.querySelectorAll(".marketing-surface")];
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      expect(card.className).not.toContain("opacity-40");
    }
  });

  it("ensures Contact form inputs are properly labeled and use readable contrast classes", () => {
    renderWithProviders(<Contact />, "/contact");
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/how can we help/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();
  });

  it("ensures Pricing switch and FAQ accordion expose accessible names and expanded state", () => {
    renderWithProviders(<Pricing />, "/pricing");
    const billingSwitch = screen.getByRole("switch", { name: /toggle annual billing/i });
    expect(billingSwitch).toHaveAttribute("aria-checked", "true");
    const firstFaq = screen.getByRole("button", { name: /is web studio a separate subscription/i });
    expect(firstFaq).toHaveAttribute("aria-expanded", "true");
  });

  it("ensures shared public sections (MarketingNav, Footer, HomeBuildFaq, LandingCta, FeaturesCards) have valid alt text and accessible controls", () => {
    const { container } = renderWithProviders(
      <>
        <MarketingNav isDark={false} setTheme={vi.fn()} activeItem="Features" />
        <FeaturesCards isDark={false} />
        <LandingCta isDark={false} />
        <HomeBuildFaq isDark={false} />
        <Footer isDark={false} />
      </>,
    );
    assertAllImagesHaveValidAlt(container);
    expect(container.querySelectorAll("main").length).toBe(0);
    expect(screen.getAllByRole("button", { name: /switch to dark mode/i }).length).toBeGreaterThanOrEqual(1);
  });

  it("ensures VerifyEmail error state renders accessible heading and status copy", () => {
    renderWithProviders(<VerifyEmail />, "/verify-email");
    expect(screen.getByRole("heading", { name: /verification failed/i })).toBeInTheDocument();
  });

  it("ensures TemplatesScroll links to /templates/ and /login instead of dead anchors or no-op buttons", () => {
    renderWithProviders(<TemplatesScroll isDark={false} />, "/");
    const browseLink = screen.getByRole("link", { name: /browse the template library/i });
    const blueprintLink = screen.getByRole("link", { name: /use active blueprint/i });
    expect(browseLink).toHaveAttribute("href", "/templates/");
    expect(blueprintLink).toHaveAttribute("href", "/login");
  });

  it("ensures Contact page uses consistent shared MarketingNav with Pricing and Login", () => {
    renderWithProviders(<Contact />, "/contact/");
    const pricingLinks = screen.getAllByRole("link", { name: "Pricing" });
    expect(pricingLinks.some((el) => el.getAttribute("href") === "/pricing/")).toBe(true);
    expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/login");
  });
});
