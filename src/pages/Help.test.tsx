import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import Help from "./Help";
import formsApi from "@/api/forms";

vi.mock("@/api/forms", () => ({
  default: {
    submitForm: vi.fn(),
  },
}));

vi.mock("@/components/landing/MarketingNav", () => ({
  default: () => <nav aria-label="Primary" />,
}));

vi.mock("./Footer", () => ({
  default: () => <footer />,
}));

function renderHelp(initialEntry = "/help?websiteId=site-123") {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Help />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe("Help page (WS-HELP-UI)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Help Center heading, FAQ items, Email Support form, and Community link without live chat or phone", () => {
    renderHelp();
    expect(screen.getByRole("heading", { name: "Help Center" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Frequently Asked Questions" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Email Support" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Visit Community/i })).toBeInTheDocument();
    expect(screen.queryByText(/live chat/i)).not.toBeInTheDocument();
  });

  it("filters FAQ items by search query and allows clearing search", () => {
    renderHelp();
    const search = screen.getByLabelText("Search help topics");
    fireEvent.change(search, { target: { value: "custom domain" } });
    expect(screen.getByText("How do I connect a custom domain?")).toBeInTheDocument();
    expect(screen.queryByText("How do I start a new website?")).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "zzzz-nonexistent" } });
    expect(screen.getByText("No matching help topics found.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByText("How do I start a new website?")).toBeInTheDocument();
  });

  it("validates required support form fields", () => {
    renderHelp();
    fireEvent.click(screen.getByRole("button", { name: /Send Message/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter your name.");

    fireEvent.change(screen.getByLabelText("Your Name"), { target: { value: "Alex" } });
    fireEvent.click(screen.getByRole("button", { name: /Send Message/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter a valid email address.");

    fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: "alex@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Send Message/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter a message before sending.");
  });

  it("shows retry message on network failure and succeeds on retry", async () => {
    vi.mocked(formsApi.submitForm)
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValueOnce({ data: { success: true } } as any);

    renderHelp();
    fireEvent.change(screen.getByLabelText("Your Name"), { target: { value: "Alex" } });
    fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("How can we help?"), { target: { value: "Need help publishing." } });

    fireEvent.click(screen.getByRole("button", { name: /Send Message/i }));

    await waitFor(() => {
      expect(screen.getByText("Could not send your message")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Try Again/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Try Again/i }));
    await waitFor(() => {
      expect(screen.getByText("Message sent")).toBeInTheDocument();
    });
    expect(formsApi.submitForm).toHaveBeenCalledTimes(2);
  });

  it("renders embedded dashboard mode without landing navbar or footer", () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/dashboard/help?websiteId=site-123"]}>
          <Help embedded />
        </MemoryRouter>
      </HelmetProvider>
    );
    expect(screen.getByRole("heading", { name: "Help Center" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Primary" })).not.toBeInTheDocument();
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();
  });
});
