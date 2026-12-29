import { describe, it, expect, vi, beforeEach } from "vitest";
import apiClient from "@/api/client";
import { getStoredUser, invalidateSessionCache, validateSession } from "./authSession";

describe("WS-LEFT-V session resilience & timeout", () => {
  beforeEach(() => {
    localStorage.clear();
    invalidateSessionCache();
    vi.restoreAllMocks();
  });

  it("configures a finite request timeout on apiClient (WS-004)", () => {
    expect(apiClient.defaults.timeout).toBeGreaterThan(0);
  });

  it("keeps the stored user signed in when /users/me fails with a network drop (WS-NEW-20)", async () => {
    const user = { id: "user-1", name: "Test User", role: "USER" };
    localStorage.setItem("user", JSON.stringify(user));

    vi.spyOn(apiClient, "get").mockRejectedValueOnce(new Error("Network Error"));

    const result = await validateSession(true);
    expect(result).toEqual({ valid: true, user });
    expect(getStoredUser()).toEqual(user);
  });

  it("clears the stored user when /users/me returns 401 (WS-NEW-20)", async () => {
    const user = { id: "user-1", name: "Test User", role: "USER" };
    localStorage.setItem("user", JSON.stringify(user));

    vi.spyOn(apiClient, "get").mockRejectedValueOnce({ response: { status: 401 } });

    const result = await validateSession(true);
    expect(result).toEqual({ valid: false, user: null });
    expect(getStoredUser()).toBeNull();
  });
});
