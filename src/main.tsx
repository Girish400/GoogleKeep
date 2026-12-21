import { useEffect, useReducer, useState } from "react";
import { createRoot } from "react-dom/client";
import { initializeApp } from "firebase/app";
import {
  initializeAuth,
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
const auth = initializeAuth(app, {
  persistence: inMemoryPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
});

function Root() {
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
      if (!user && s.write) {
        s.unsubscribe?.();
        s.write = undefined;
        s.ready = false;
        s.update("Authentication required");
      }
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
  async function connect() {
    if (waiting) return;
    setWaiting(true);
    try {
      const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
      const [{ getFirestore }, { save, watch }] = await Promise.all([
        import("firebase/firestore"),
        import("./store"),
      ]);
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
        if (s.dirty) {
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
      setWaiting(false);
    }
  }
  async function disconnect() {
    if (s.busy) {
      s.update("Saving · please wait");
      return;
    }
    if (s.dirty && !confirm("Discard unsaved edits and disconnect?")) return;
    s.stop();
    try {
      localStorage.removeItem(s.key);
    } catch {
      alert("Could not clear drafts. Clear site data on this device.");
    }
    await signOut(auth);
    const guest = new Session(render);
    guest.load("folio:guest");
    setSession(guest);
  }
  return (
    <>
      {assignment && (
        <div className="toast" role="status">
          {assignment}
        </div>
      )}
      <App
        team={s.write ? team : undefined}
        key={s.key}
        data={s.data}
        change={(d) => s.change(d)}
        status={waiting ? "Signing in…" : s.status}
        connected={!!s.write}
        connect={connect}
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
