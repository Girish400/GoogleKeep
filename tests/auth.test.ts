import { it, expect, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import type { Data } from "../src/model";
const popup = vi.fn();
const current = { uid: "test-user" };
const store = vi.fn();
let tokenChanged: (u: null | typeof current) => void;
const stop = vi.fn();
vi.mock("firebase/auth", () => ({
  initializeAuth: () => ({ currentUser: current }),
  browserPopupRedirectResolver: {},
  inMemoryPersistence: { type: "NONE" },
  indexedDBLocalPersistence: { type: "LOCAL" },
  setPersistence: store,
  GoogleAuthProvider: class {
    setCustomParameters = vi.fn();
  },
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
  await act(async () => tokenChanged(null));
  const login = () =>
    fireEvent.click(
      screen.getByRole("button", { name: "Sign in with Google" }),
    );
  popup
    .mockRejectedValueOnce({ code: "auth/user-cancelled" })
    .mockResolvedValueOnce({ user: { uid: "test-user" } });
  login();
  const busy = screen.getByRole("button", {
    name: "Signing in…",
  }) as HTMLButtonElement;
  expect(busy.disabled).toBe(true);
  fireEvent.click(busy);
  expect(popup).toHaveBeenCalledTimes(1);
  await screen.findByTitle("Sign-in failed · retry");
  fireEvent.click(screen.getByRole("button", { name: "Use email" }));
  fireEvent.change(screen.getByLabelText("Google account email"), {
    target: { value: "test@example.org" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
  expect(popup.mock.calls[1][1].setCustomParameters).toHaveBeenCalledWith({
    login_hint: "test@example.org",
  });
  // Wait for React to subscribe with the signed-in session before simulating token loss.
  const guestObserver = tokenChanged;
  await screen.findByTitle("Saved");
  await waitFor(() => expect(tokenChanged).not.toBe(guestObserver));
  act(() => tokenChanged(null));
  expect(stop).toHaveBeenCalled();
  expect(screen.getByTitle("Authentication required")).toBeTruthy();
  await act(async () => tokenChanged(current));
  await screen.findByTitle("Saved");
  expect(popup).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "Settings" }));
  const remember = screen.getByLabelText(
    "Stay signed in on this device",
  ) as HTMLInputElement;
  expect(remember.checked).toBe(true);
  await act(async () => {
    fireEvent.click(remember);
  });
  expect(store).toHaveBeenCalledWith(expect.anything(), { type: "NONE" });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));
  });
  expect(
    screen.getByRole("button", { name: "Sign in with Google" }),
  ).toBeTruthy();
});
