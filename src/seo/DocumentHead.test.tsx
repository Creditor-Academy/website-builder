import { describe, expect, it } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter, useNavigate } from "react-router-dom";
import DocumentHead from "./DocumentHead";
import { SEO_PAGES } from "./metadata";

describe("DocumentHead dynamic article SEO updates", () => {
  const guidePages = SEO_PAGES.filter((entry) => entry.path.startsWith("/guides/"));

  it("updates title, description, canonical, Open Graph, and Twitter tags across two posts without duplicates", async () => {
    expect(guidePages.length).toBeGreaterThanOrEqual(2);
    const first = guidePages[0]!;
    const second = guidePages[1]!;
    let goTo: (to: string) => void = () => {};

    function Harness() {
      const navigate = useNavigate();
      goTo = (to: string) => navigate(to);
      return <DocumentHead />;
    }

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={[first.path]}>
          <Harness />
        </MemoryRouter>
      </HelmetProvider>,
    );

    await waitFor(() => {
      expect(document.title).toBe(first.title);
    });
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(first.description);
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `https://webstudio.lmsathena.com${first.path}/`,
    );
    expect(document.head.querySelector('meta[property="og:type"]')?.getAttribute("content")).toBe("article");
    expect(document.head.querySelector('meta[property="og:image"]')?.getAttribute("content")).toBe(
      `https://webstudio.lmsathena.com${first.article!.image}`,
    );

    await act(async () => {
      goTo(second.path);
    });

    await waitFor(() => {
      expect(document.title).toBe(second.title);
    });
    const view = window as Window & { dataLayer?: { event?: string; page_title?: string; page_path?: string; page_location?: string }[] };
    const views = (view.dataLayer ?? []).filter((entry) => entry.event === "page_view");
    expect(views).toHaveLength(1);
    expect(views[0]?.page_title).toBe(second.title);
    expect(document.title).toBe(second.title);
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(second.description);
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `https://webstudio.lmsathena.com${second.path}/`,
    );
    expect(document.head.querySelectorAll('meta[property="og:title"]')).toHaveLength(1);
    expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute("content")).toBe(second.title);
    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute("content")).toBe(
      `https://webstudio.lmsathena.com${second.path}/`,
    );
    expect(document.head.querySelector('meta[property="og:image"]')?.getAttribute("content")).toBe(
      `https://webstudio.lmsathena.com${second.article!.image}`,
    );
    expect(document.head.querySelector('meta[name="twitter:title"]')?.getAttribute("content")).toBe(second.title);
    expect(document.head.querySelector('meta[name="twitter:image"]')?.getAttribute("content")).toBe(
      `https://webstudio.lmsathena.com${second.article!.image}`,
    );
  });

  it("does not send a reset-password token in the SPA page_view", async () => {
    let goTo: (to: string) => void = () => {};

    function Harness() {
      const navigate = useNavigate();
      goTo = (to: string) => navigate(to);
      return <DocumentHead />;
    }

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/reset-password?token=secret-token"]}>
          <Harness />
        </MemoryRouter>
      </HelmetProvider>,
    );

    await act(async () => {
      goTo("/login");
    });
    await act(async () => {
      goTo("/reset-password?token=secret-token");
    });

    const view = window as Window & { dataLayer?: { event?: string; page_path?: string; page_location?: string }[] };
    const views = (view.dataLayer ?? []).filter((entry) => entry.event === "page_view");
    const reset = views.find((entry) => entry.page_path === "/reset-password");
    expect(reset).toBeDefined();
    expect(JSON.stringify(views)).not.toContain("secret-token");
    expect(reset?.page_location).not.toContain("?");
  });
});
