import { it, expect, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import type { Data } from "../src/model";
const popup = vi.fn();
let tokenChanged: (u: null) => void;
const stop = vi.fn();
vi.mock("firebase/auth", () => ({
  initializeAuth: () => ({}),
  browserPopupRedirectResolver: {},
  inMemoryPersistence: {},
  GoogleAuthProvider: class {},
  signOut: vi.fn(),
  signInWithPopup: popup,
  onIdTokenChanged: (_: unknown, cb: typeof tokenChanged) => {
    tokenChanged = cb;
    return () => {};
  },
}));
vi.mock("firebase/firestore", () => ({ getFirestore: () => ({}) }));
vi.mock("../src/store", () => ({
  watch: (_: unknown, uid: string, receive: (data: Data) => void) => {
    expect(uid).toBe("test-user");
    receive({ notes: [], labels: [] });
    return stop;
  },
  save: vi.fn(),
}));
it("handles denied consent, accepted sign-in and session loss", async () => {
  document.body.innerHTML = '<div id="root"></div>';
  await act(async () => {
    await import("../src/main");
  });
  const login = () =>
    fireEvent.click(
      screen.getByRole("button", { name: "Sign in with Google" }),
    );
  popup
    .mockRejectedValueOnce({ code: "auth/user-cancelled" })
    .mockResolvedValueOnce({ user: { uid: "test-user" } });
  login();
  await screen.findByTitle("Sign-in failed · retry");
  login();
  await screen.findByTitle("Saved");
  act(() => tokenChanged(null));
  expect(stop).toHaveBeenCalled();
  expect(screen.getByTitle("Authentication required")).toBeTruthy();
});
