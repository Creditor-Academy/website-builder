import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import AdminHelp from "./AdminHelp";
import messagesApi from "@/api/messages";
import formsApi from "@/api/forms";

vi.mock("@/api/messages", () => ({
  default: {
    getMessages: vi.fn(),
  },
}));

vi.mock("@/api/forms", () => ({
  default: {
    markAsRead: vi.fn(),
  },
}));

function renderAdminHelp() {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={["/admin/help"]}>
        <AdminHelp />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe("AdminHelp page (WS-HELP-UI)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads support requests, filters by status/search, and marks a request resolved", async () => {
    vi.mocked(messagesApi.getMessages).mockResolvedValue({
      data: {
        data: [
          {
            id: "msg-1",
            sender_name: "Sam",
            sender_email: "sam@example.com",
            subject: "[Support] Publishing & Domains",
            message: "Cannot publish site",
            status: "unread",
            is_read: false,
          },
          {
            id: "msg-2",
            sender_name: "Pat",
            sender_email: "pat@example.com",
            subject: "[Support] Other",
            message: "Already handled",
            status: "read",
            is_read: true,
          },
        ],
      },
    } as any);
    vi.mocked(formsApi.markAsRead).mockResolvedValue({ data: { success: true } } as any);

    renderAdminHelp();

    await waitFor(() => {
      expect(screen.getByText("Cannot publish site")).toBeInTheDocument();
    });
    expect(screen.getByText("Already handled")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pending" }));
    expect(screen.getByText("Cannot publish site")).toBeInTheDocument();
    expect(screen.queryByText("Already handled")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Mark Resolved/i }));
    await waitFor(() => {
      expect(formsApi.markAsRead).toHaveBeenCalledWith("msg-1");
    });

    fireEvent.click(screen.getByRole("button", { name: "All" }));
    fireEvent.change(screen.getByLabelText("Search support requests"), {
      target: { value: "Pat" },
    });
    expect(screen.getByText("Already handled")).toBeInTheDocument();
    expect(screen.queryByText("Cannot publish site")).not.toBeInTheDocument();
  });

  it("shows retry UI on load error and reloads on Try Again", async () => {
    vi.mocked(messagesApi.getMessages)
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({ data: { data: [] } } as any);

    renderAdminHelp();

    await waitFor(() => {
      expect(screen.getByText("Failed to load support requests")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Try Again/i }));
    await waitFor(() => {
      expect(screen.getByText("No support requests found")).toBeInTheDocument();
    });
    expect(messagesApi.getMessages).toHaveBeenCalledTimes(2);
  });
});
