import { useEffect, useReducer, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  indexedDBLocalPersistence,
  setPersistence,
  type User,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  inMemoryPersistence,
  signInWithPopup,
  signOut,
  onIdTokenChanged,
} from "firebase/auth";

import config from "./firebase-web.json";
import { Session } from "./session";

import App from "./App";
import "./style.css";

const app = initializeApp(config, "folio");
const rememberKey = "folio:remember";
function rememberDevice() {
  try {
    return localStorage.getItem(rememberKey) !== "off";
  } catch {
    return false;
  }
}
const auth = initializeAuth(app, {
  persistence: rememberDevice()
    ? [indexedDBLocalPersistence, inMemoryPersistence]
    : inMemoryPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
});

function Root() {
  const [remember, setRemember] = useState(rememberDevice);
  const [starting, setStarting] = useState(true);
  const restoredLogin = useRef(false);
  const connecting = useRef(false);
  const changing = useRef(false);
  async function toggleRemember() {
    if (changing.current || connecting.current) return;
    changing.current = true;
    const next = !remember;
    try {
      await setPersistence(
        auth,
        next ? indexedDBLocalPersistence : inMemoryPersistence,
      );
      setRemember(next);
      localStorage.setItem(rememberKey, next ? "on" : "off");
    } catch {
      alert(
        "Could not save the sign-in preference. Disconnect before leaving a shared device.",
      );
    } finally {
      changing.current = false;
    }
  }
  function reset(message: string) {
    s.stop();
    setGuestTrip(null);
    setTeam(undefined);
    const guest = new Session(render);
    guest.load("folio:guest");
    guest.status = message;
    setSession(guest);
  }
  const [guestTrip, setGuestTrip] = useState<
    import("./tripModel").TripData | null
  >(null);
  const [team, setTeam] = useState<import("./teamModel").TeamState>();
  const [assignment, announce] = useState("");
  useEffect(() => {
    if (!assignment) return;
    const timer = setTimeout(() => announce(""), 6000);
    return () => clearTimeout(timer);
  }, [assignment]);
  const [, render] = useReducer((x) => x + 1, 0);
  const [s, setSession] = useState(() => {
    const guest = new Session(render);
    guest.load("folio:guest");
    return guest;
  });
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    const offline = () => s.update("Offline");
    const online = () => s.refresh?.();
    const warn = (e: BeforeUnloadEvent) => {
      if (
        (s.dirty && !s.persistent) ||
        document.querySelector(".team [data-unsaved=true]")
      ) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    window.addEventListener("beforeunload", warn);
    const unsubscribe = onIdTokenChanged(auth, (user) => {
      if (connecting.current) return;
      if (s.write && (!user || s.key !== "folio:user:" + user.uid)) {
        reset("Authentication required");
      } else if (user && !s.write && !s.dirty) {
        void connect(user);
        return;
      }
      setStarting(false);
    });
    return () => {
      unsubscribe();
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      window.removeEventListener("beforeunload", warn);
    };
  }, [s]);
  useEffect(() => {
    const sent = new Set<string>();
    const check = () => {
      for (const n of s.data.notes) {
        const key = n.id + n.reminder;
        if (
          !n.trashed &&
          n.reminder &&
          Date.parse(n.reminder) <= Date.now() &&
          !sent.has(key) &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          sent.add(key);
          if (navigator.serviceWorker?.controller)
            void navigator.serviceWorker.ready.then((r) =>
              r.showNotification("Folio · Reminder due", { tag: key }),
            );
          else
            try {
              new Notification("Folio · Reminder due");
            } catch {
              /* in-app indicator remains available */
            }
        }
      }
    };
    const t = setInterval(check, 15000);
    return () => clearInterval(t);
  }, [s]);
  useEffect(() => {
    if (!s.write || !auth.currentUser?.email) return;
    const user = auth.currentUser;
    let closed = false,
      stop: (() => void) | undefined;
    void Promise.all([import("firebase/firestore"), import("./teamStore")])
      .then(([{ getFirestore }, { profile, connectTeam }]) => {
        if (!closed)
          stop = connectTeam(
            getFirestore(app),
            profile(user),
            setTeam,
            (message) => {
              announce(message);
              if (
                "Notification" in window &&
                Notification.permission === "granted" &&
                navigator.serviceWorker?.controller
              )
                void navigator.serviceWorker.ready.then((r) =>
                  r.showNotification("Folio", { body: message }),
                );
            },
          );
      })
      .catch(() => {
        if (!closed)
          announce("Shared notes could not load. Reconnect to retry.");
      });
    return () => {
      closed = true;
      stop?.();
      setTeam(undefined);
    };
  }, [s, s.write]);
  async function connect(restored?: User, email?: string) {
    if (connecting.current || changing.current) return;
    connecting.current = true;
    setWaiting(true);
    try {
      const provider = new GoogleAuthProvider();
      if (email) provider.setCustomParameters({ login_hint: email });
      const user = restored ?? (await signInWithPopup(auth, provider)).user;
      const [{ getFirestore }, { save, watch }] = await Promise.all([
        import("firebase/firestore"),
        import("./store"),
      ]);
      if (restored && auth.currentUser?.uid !== restored.uid) return;
      const db = getFirestore(app);
      const key = "folio:user:" + user.uid;
      if (s.key !== "folio:guest" && s.key !== key) {
        await signOut(auth);
        s.update("Use your original account");
        return;
      }
      const session = s.key === key ? s : new Session(render);
      if (session !== s) {
        session.load(key);
        if (s.dirty && !restored) {
          if (
            !confirm(
              "Add these device notes to the selected Google account? Cancel to stay on device.",
            )
          ) {
            await signOut(auth);
            return;
          }
          session.change({
            notes: [...s.data.notes, ...session.data.notes],
            labels: [...new Set([...s.data.labels, ...session.data.labels])],
          });
          if (session.status.startsWith("Invalid")) {
            await signOut(auth);
            s.update("Export your drafts before signing in");
            return;
          }
          if (s.persistent) {
            if (
              !session.persistent &&
              !confirm(
                "Keep an unencrypted copy of the entire signed-in notebook on this device too? Cancel to leave the guest draft here and stop sign-in.",
              )
            ) {
              await signOut(auth);
              return;
            }
            session.persistent = true;
            session.update("Transferring drafts");
            if (!session.persistent) {
              await signOut(auth);
              s.update("Export drafts before sign-in");
              return;
            }
            localStorage.removeItem(s.key);
          }
        }
        s.stop();
        setSession(session);
      }
      restoredLogin.current = Boolean(restored);
      session.write = (base, next) => save(db, user.uid, base, next);
      session.refresh = () => {
        session.unsubscribe?.();
        session.ready = false;
        session.update("Synchronizing");
        session.unsubscribe = watch(
          db,
          user.uid,
          (d) => session.receive(d),
          () => {
            session.ready = false;
            session.update("Sync failed · retry");
          },
        );
      };
      session.refresh();
    } catch (e) {
      const code = (e as { code?: string }).code;
      s.update(
        code === "auth/popup-closed-by-user"
          ? "Sign-in cancelled"
          : code === "auth/popup-blocked"
            ? "Allow popups to sign in"
            : "Sign-in failed · retry",
      );
    } finally {
      connecting.current = false;
      setStarting(false);
      setWaiting(false);
    }
  }
  async function disconnect() {
    if (s.busy) {
      s.update("Saving · please wait");
      return;
    }
    if (
      (s.dirty || document.querySelector(".team [data-unsaved=true]")) &&
      !confirm("Discard unsaved edits and disconnect?")
    )
      return;
    connecting.current = true;
    try {
      await signOut(auth);
    } catch {
      alert("Could not disconnect. Retry before leaving this device.");
      return;
    } finally {
      connecting.current = false;
    }
    try {
      localStorage.removeItem(s.key);
    } catch {
      alert("Could not clear drafts. Clear site data on this device.");
    }
    reset("Sign in to sync");
  }
  if (starting)
    return (
      <div className="folio">
        <p role="status" className="p-6">
          Opening Folio…
        </p>
      </div>
    );
  return (
    <>
      {assignment && (
        <div className="toast" role="status">
          {assignment}
        </div>
      )}
      <App
        guestTrip={guestTrip ?? undefined}
        onTripDraft={setGuestTrip}
        team={s.write ? team : undefined}
        key={s.key}
        data={s.data}
        change={(d) => s.change(d)}
        status={waiting ? "Signing in…" : s.status}
        connected={!!s.write}
        checkDatabase={
          s.write
            ? async () => {
                const uid = auth.currentUser?.uid;
                if (
                  !uid ||
                  s.key !== "folio:user:" + uid ||
                  s.status !== "Saved"
                )
                  throw Error();
                const [{ getFirestore }, { checkDatabase }] = await Promise.all(
                  [import("firebase/firestore"), import("./checkDatabase")],
                );
                return checkDatabase(
                  getFirestore(app),
                  uid,
                  s.data,
                  restoredLogin.current,
                );
              }
            : undefined
        }
        connecting={waiting}
        connect={(email) => void connect(undefined, email)}
        remember={remember}
        toggleRemember={toggleRemember}
        disconnect={disconnect}
        persistent={s.persistent}
        toggleDrafts={() => s.toggle()}
        retry={() => {
          if (!s.write) {
            if (!s.persistent) void connect();
            else s.update("Draft on device");
          } else if (!s.busy) {
            if (s.dirty && s.ready) void s.flush();
            else s.refresh?.();
          }
        }}
        conflict={!!s.conflict}
        resolve={(v) => s.resolve(v)}
        notifications={async () => {
          if (
            !("Notification" in window) ||
            (await Notification.requestPermission()) !== "granted"
          )
            alert(
              "Browser notifications unavailable. Reminders remain visible in Folio.",
            );
        }}
      />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("./sw.js");
