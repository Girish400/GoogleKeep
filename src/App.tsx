import Assistant from "./Assistant";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Sparkles,
  MapPinned,
  Users,
  UserRoundCheck,
  Send,
  FolderOpen,
  Share2,
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  Check,
  Clock3,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Grid2X2,
  List,
  ListChecks,
  Menu,
  NotebookPen,
  Palette,
  PanelLeft,
  PenLine,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  SquareCheck,
  StickyNote,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  newNote,
  search,
  download,
  parseImport,
  type Props,
  type Note,
} from "./model";
import "./style.css";
import Team from "./Team";
import Trip from "./Trip";
import { blankTrip } from "./tripModel";
import { teamPages, type TeamPage } from "./teamModel";

const colors: Note["color"][] = [
  "paper",
  "honey",
  "peach",
  "rose",
  "lilac",
  "sky",
  "mint",
  "sage",
];
const pages = {
  Notes: StickyNote,
  Recent: Clock3,
  Reminders: Bell,
  Archived: Archive,
  Trash: Trash2,
};
type Page = keyof typeof pages;
const toggle = (xs: string[], s: string) =>
  xs.includes(s) ? xs.filter((x) => x !== s) : [...xs, s];
const date = (s: string) =>
  new Date(s).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const localTime = (s: string) =>
  s
    ? new Date(Date.parse(s) - new Date(s).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)
    : "";
const item = (content = "") => ({
  id: crypto.randomUUID(),
  content,
  completed: false,
});
function icon(name: string, child: ReactNode, run: () => void, active = false) {
  return (
    <button
      aria-label={name}
      title={name}
      className={active ? "active" : ""}
      onClick={(e) => {
        e.stopPropagation();
        run();
      }}
    >
      {child}
    </button>
  );
}
function pendingCheck(uid: string) {
  try {
    return !!localStorage.getItem("folio:check:" + uid);
  } catch {
    return false;
  }
}
function Modal({
  name,
  close,
  children,
}: {
  name: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (d.showModal) d.showModal();
    else d.open = true;
    d.querySelector<HTMLInputElement>("input")?.focus();
    return () => d.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={name}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="inside">{children}</div>
    </dialog>
  );
}

function Art() {
  return (
    <svg viewBox="0 0 310 175" width="265" aria-hidden="true">
      <ellipse
        cx="155"
        cy="151"
        rx="119"
        ry="10"
        fill="#a8996b"
        opacity=".18"
      />
      <circle cx="152" cy="87" r="73" fill="#e3e8ce" />
      <g fill="#87a079">
        <path d="M95 147Q41 140 36 93Q78 97 95 147M83 107Q55 84 68 54Q93 76 83 107M214 137Q208 76 273 61Q266 116 214 137" />
        <path
          fill="#396951"
          d="M220 145Q241 113 285 119Q266 147 220 145M209 104Q195 67 225 42Q243 73 209 104M69 144Q46 124 16 131Q40 151 69 144"
        />
      </g>
      <g
        stroke="#264b3e"
        strokeWidth="2.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g transform="rotate(10 150 90)">
          <rect x="114" y="29" width="92" height="115" fill="#49785e" rx="7" />
          <path d="M185 31v54l-7-6-6 6V31" fill="#eaa654" />
        </g>
        <g transform="rotate(-9 143 92)">
          <rect x="96" y="37" width="95" height="111" fill="#e7b763" rx="7" />
          <rect x="92" y="32" width="95" height="111" fill="#fffdf4" rx="7" />
          <path d="M115 33v109" stroke="#d9b694" strokeWidth="1" />
          {[50, 70, 90, 110, 130].map((y) => (
            <path key={y} d={"M101 " + y + "h-15"} strokeWidth="4" />
          ))}
          <path
            d="M128 61h40m-40 16h31m-31 16h38m-38 16h18"
            stroke="#809982"
            strokeWidth="3"
          />
        </g>
        <g transform="rotate(34 194 108)">
          <rect x="187" y="52" width="14" height="84" fill="#f7b447" />
          <path d="M187 136l7 19 7-19Z" fill="#ffe5bc" />
          <path d="M194 154v-6m0-79v65" />
          <rect x="187" y="48" width="14" height="15" rx="3" fill="#ef997d" />
        </g>
        <path
          fill="#ffc35c"
          d="M47 38q13 0 13-14 0 14 13 14-13 0-13 14 0-14-13-14M243 29q8 0 8-9 0 9 8 9-8 0-8 9 0-9-8-9"
        />
      </g>
    </svg>
  );
}

export default function App(p: Props) {
  const [checking, setChecking] = useState(false),
    [report, setReport] = useState("");
  const [area, setArea] = useState<TeamPage | undefined>(
    p.guestTrip ? "Day trips" : undefined,
  );
  const [selected, select] = useState(p.guestTrip && p.connected ? "new" : "");
  function canLeave() {
    return (
      !document.querySelector(".team [data-unsaved=true]") ||
      confirm("Discard unsaved edits?")
    );
  }
  function navigate(next: TeamPage, id = "") {
    if (!canLeave()) return;
    p.onTripDraft?.(null);
    setArea(next);
    select(id);
    query("");
    menu(false);
    close();
  }
  const { data, change } = p;
  const { notes, labels } = data;
  const [page, setPage] = useState<Page>("Notes"),
    [q, query] = useState(""),
    [tags, setTags] = useState<string[]>([]),
    [palette, setPalette] = useState<string[]>([]);
  const [filters, filter] = useState(false),
    [list, layout] = useState(false),
    [sort, order] = useState<"updated" | "created">("updated");
  const [drawer, menu] = useState(false),
    [panel, open] = useState(
      p.connected && location.hash === "#verify" ? "Settings" : "",
    ),
    [id, edit] = useState(""),
    [tool, show] = useState("");
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("folio-theme") || "system";
    } catch {
      return "system";
    }
  });
  const [notice, tell] = useState<{ msg: string; undo?: () => void }>(),
    [now, tick] = useState(() => Date.now());
  const finder = useRef<HTMLInputElement>(null);
  const note = notes.find((n) => n.id === id);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => tell(undefined), 7000);
      return () => clearTimeout(t);
    }
  }, [notice]);
  function go(target: Page, chosen: string[] = []) {
    if (!canLeave()) return;
    p.onTripDraft?.(null);
    setArea(undefined);
    select("");
    setPage(target);
    setTags(chosen);
    setPalette([]);
    query("");
    filter(false);
    menu(false);
  }
  function close() {
    open("");
    edit("");
    show("");
  }
  function create(checklist = false) {
    const n = {
      ...newNote(),
      checklist,
      items: checklist ? [item()] : [],
      labels: tags.filter((t) => labels.includes(t)),
      color: colors.find((c) => c === palette[0]) || "paper",
    };
    change({ ...data, notes: [n, ...notes] });
    go("Notes");
    edit(n.id);
    show("");
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") {
        menu(false);
        filter(false);
        return;
      }
      if (note && !p.conflict && (e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        p.retry();
        return;
      }
      if (note || panel || p.conflict || area) return;
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        finder.current?.focus();
        return;
      }
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,select"))
      )
        return;
      if (e.key === "/") {
        e.preventDefault();
        finder.current?.focus();
      }
      if (e.key === "n" || e.key === "c") {
        e.preventDefault();
        create(e.key === "c");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function patch(n: Note, part: Partial<Note>) {
    change({
      ...data,
      notes: notes.map((x) => (x.id === n.id ? { ...x, ...part } : x)),
    });
  }
  function move(n: Note, part: Partial<Note>, msg: string) {
    patch(n, part);
    close();
    tell({
      msg,
      undo: () => {
        const current = notesRef.current;
        change({
          ...current,
          notes: current.notes.map((x) =>
            x.id === n.id
              ? { ...x, archived: n.archived, trashed: n.trashed }
              : x,
          ),
        });
      },
    });
  }
  const notesRef = useRef(data);
  useEffect(() => {
    notesRef.current = data;
  }, [data]);
  function actions(n: Note) {
    return n.trashed ? (
      <>
        {icon("Restore", <RotateCcw />, () =>
          move(n, { trashed: false, archived: false }, "Restored"),
        )}
        {icon("Delete forever", <Trash2 />, () => {
          if (confirm("Permanently delete this note? This cannot be undone.")) {
            change({ ...data, notes: notes.filter((x) => x.id !== n.id) });
            close();
            tell({ msg: "Deleted forever" });
          }
        })}
      </>
    ) : (
      <>
        {icon("Duplicate", <Copy />, () => {
          const copy = {
            ...n,
            ...newIdentity(),
            archived: false,
            trashed: false,
            pinned: false,
            title: n.title.slice(0, 493) + " (copy)",
            items: n.items.map((x) => ({ ...x, id: crypto.randomUUID() })),
          };
          change({ ...data, notes: [copy, ...notes] });
          go("Notes");
          edit(copy.id);
          show("");
        })}
        {icon(
          n.archived ? "Unarchive" : "Archive",
          n.archived ? <ArchiveRestore /> : <Archive />,
          () =>
            move(
              n,
              { archived: !n.archived },
              n.archived ? "Unarchived" : "Archived",
            ),
        )}
        {icon("Move to trash", <Trash2 />, () =>
          move(n, { trashed: true }, "Moved to trash"),
        )}
      </>
    );
  }
  function newIdentity() {
    const { id, created, updated, version } = newNote();
    return { id, created, updated, version };
  }
  function pin(n: Note) {
    return icon(
      n.pinned ? "Unpin" : "Pin",
      n.pinned ? <PinOff /> : <Pin />,
      () => patch(n, { pinned: !n.pinned }),
      n.pinned,
    );
  }
  function addLabel(assign?: Note) {
    const name = prompt("New label")?.trim();
    if (!name) return;
    if (name.length > 60 || labels.length >= 100)
      return alert("Use up to 100 labels of 60 characters each.");
    if (labels.includes(name)) {
      alert("Label already exists");
      return;
    }
    change({
      labels: [...labels, name],
      notes: notes.map((x) =>
        x.id === assign?.id ? { ...x, labels: [...x.labels, name] } : x,
      ),
    });
  }
  function rename(old: string, name: string) {
    if (name.length > 60) return alert("Use up to 60 characters.");
    if (name === old || labels.includes(name)) return;
    const replace = (xs: string[]) =>
      xs.flatMap((x) => (x !== old ? [x] : name ? [name] : []));
    setTags(replace(tags));
    change({
      labels: replace(labels),
      notes: notes.map((x) =>
        x.labels.includes(old) ? { ...x, labels: replace(x.labels) } : x,
      ),
    });
  }
  async function load(file: File) {
    try {
      const next = parseImport(await file.text());
      if (confirm("Add " + next.notes.length + " notes and merge labels?")) {
        const latest = notesRef.current;
        if (new Set([...latest.labels, ...next.labels]).size > 100)
          return alert("Import would exceed 100 labels.");
        change({
          notes: [...latest.notes, ...next.notes],
          labels: [...new Set([...latest.labels, ...next.labels])],
        });
        close();
        go("Notes");
      }
    } catch {
      alert("Import failed. Choose a valid Folio JSON backup.");
    }
  }
  const term = q.trim();
  function mark(s: string) {
    if (!term) return s;
    return s
      .split(
        new RegExp(
          "(" + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")",
          "ig",
        ),
      )
      .map((v, i) => (i % 2 ? <mark key={i}>{v}</mark> : v));
  }
  const visible = notes
    .filter(
      (n) =>
        (term
          ? page === "Trash"
            ? n.trashed
            : !n.trashed
          : page === "Trash"
            ? n.trashed
            : !n.trashed &&
              (page === "Reminders"
                ? !!n.reminder
                : page === "Archived"
                  ? n.archived
                  : !n.archived)) &&
        (!term || search(n, term)) &&
        tags.every((t) => n.labels.includes(t)) &&
        (!palette.length || palette.includes(n.color)),
    )
    .sort((a, b) =>
      page === "Reminders" && !term
        ? a.reminder.localeCompare(b.reminder)
        : b[page === "Recent" ? "updated" : sort].localeCompare(
            a[page === "Recent" ? "updated" : sort],
          ),
    );
  const shown = page === "Recent" && !term ? visible.slice(0, 10) : visible;
  function swatches(selected: string[], pick: (s: Note["color"]) => void) {
    return colors.map((c) => (
      <button
        key={c}
        title={c}
        aria-label={c}
        aria-pressed={selected.includes(c)}
        className="swatch"
        data-color={c}
        onClick={() => pick(c)}
      >
        {selected.includes(c) && <Check />}
      </button>
    ));
  }

  function items(n: Note, editing = false) {
    const sorted = [...n.items].sort(
      (a, b) => Number(a.completed) - Number(b.completed),
    );
    const done = sorted.filter((x) => x.completed).length;
    function append() {
      if (sorted.length >= 100)
        return alert("A checklist can have up to 100 items.");
      const next = item();
      patch(n, { items: [...sorted, next] });
      requestAnimationFrame(() => document.getElementById(next.id)?.focus());
    }
    return (
      <>
        <small>
          {done} of {sorted.length} complete
        </small>
        <progress value={done} max={sorted.length || 1} />
        {(editing ? sorted : sorted.slice(0, 6)).map((x, i) => {
          function swap(offset: number) {
            const next = sorted.slice();
            next.splice(i + offset, 0, ...next.splice(i, 1));
            patch(n, { items: next });
          }
          return (
            <div
              key={x.id}
              className="row task"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="checkbox"
                disabled={n.trashed}
                aria-label={x.content || "Complete item"}
                checked={x.completed}
                onChange={() =>
                  patch(n, {
                    items: sorted.map((y) =>
                      x === y ? { ...x, completed: !x.completed } : y,
                    ),
                  })
                }
              />
              {editing ? (
                <>
                  <input
                    className="grow"
                    id={x.id}
                    aria-label={"List item " + (i + 1)}
                    placeholder="List item"
                    maxLength={2000}
                    value={x.content}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.nativeEvent.isComposing)
                        append();
                    }}
                    onChange={(e) =>
                      patch(n, {
                        items: sorted.map((y) =>
                          x === y ? { ...x, content: e.target.value } : y,
                        ),
                      })
                    }
                  />
                  {sorted[i - 1]?.completed === x.completed &&
                    icon("Move up", <ArrowUp />, () => swap(-1))}
                  {sorted[i + 1]?.completed === x.completed &&
                    icon("Move down", <ArrowDown />, () => swap(1))}
                  {icon("Delete item", <X />, () =>
                    patch(n, { items: sorted.filter((y) => x !== y) }),
                  )}
                </>
              ) : (
                <span onClick={() => edit(n.id)}>{mark(x.content)}</span>
              )}
            </div>
          );
        })}
        {editing && (
          <button onClick={append}>
            <Plus />
            Add item
          </button>
        )}
      </>
    );
  }
  function reminder(n: Note) {
    return (
      n.reminder && (
        <span
          className={"chip " + (Date.parse(n.reminder) <= now ? "late" : "")}
        >
          <Bell />
          {Date.parse(n.reminder) <= now ? "Overdue · " : "Upcoming · "}
          {date(n.reminder)}
        </span>
      )
    );
  }
  function share(n: Note) {
    return (
      p.team &&
      !n.trashed &&
      icon("Share a copy", <Share2 />, async () => {
        if (
          !confirm(
            "Create a separate shared copy of the title, text and checklist? Your private original stays independent.",
          )
        )
          return;
        try {
          navigate("Shared notes", await p.team!.create(n));
        } catch {
          tell({
            msg: "Could not share. Check your connection and retry.",
          });
        }
      })
    );
  }
  function card(n: Note) {
    return (
      <article key={n.id} data-color={n.color} onClick={() => edit(n.id)}>
        <div className="row">
          <button className="grow headline" onClick={() => edit(n.id)}>
            {mark(n.title || "Untitled")}
          </button>
          {!n.trashed && pin(n)}
        </div>
        {n.checklist ? items(n) : <p>{mark(n.content)}</p>}
        <div className="row wrap badges">
          {n.archived && <small>Archived</small>}
          {reminder(n)}
          {n.labels.map((t) => (
            <span className="chip" key={t}>
              {mark(t)}
            </span>
          ))}
        </div>
        <footer className="row">
          <small className="grow">{date(n.updated)}</small>
          {share(n)}
          {actions(n)}
        </footer>
      </article>
    );
  }
  function section(ns: Note[], title = "") {
    return (
      ns.length > 0 && (
        <>
          {title && <h3>{title}</h3>}
          <div className={list ? "cards only" : "cards"}>{ns.map(card)}</div>
        </>
      )
    );
  }
  function editor(n: Note) {
    const set = (part: Partial<Note>) => patch(n, part);
    function convert() {
      if (n.checklist) {
        const content = [...n.items]
          .sort((a, b) => Number(a.completed) - Number(b.completed))
          .map((x) => x.content)
          .join("\n");
        if (content.length > 45000)
          return alert("Shorten this checklist before converting it to text.");
        set({ content, items: [], checklist: false });
      } else {
        const lines = n.content.split("\n");
        if (lines.length > 100)
          return alert("A checklist can have up to 100 items.");
        if (lines.some((x) => x.length > 2000))
          return alert("Shorten lines to 2,000 characters before converting.");
        set({ items: lines.map(item), content: "", checklist: true });
      }
    }
    const count = n.checklist
      ? n.items.map((x) => x.content).join("\n").length
      : n.content.length;
    return (
      <Modal name="Edit note" close={close}>
        <div data-color={n.color} className="paper">
          <div className="row">
            <input
              className="grow title"
              aria-label="Title"
              placeholder="Title"
              maxLength={500}
              value={n.title}
              onChange={(e) => set({ title: e.target.value })}
              readOnly={n.trashed}
            />
            {!n.trashed && pin(n)}
            {icon("Close", <X />, close)}
          </div>
          {n.checklist ? (
            items(n, !n.trashed)
          ) : (
            <textarea
              aria-label="Note"
              placeholder="Write something…"
              value={n.content}
              maxLength={45000}
              onChange={(e) => set({ content: e.target.value })}
              readOnly={n.trashed}
            />
          )}
          <div className="row wrap badges">
            {reminder(n)}
            {n.labels.map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </div>
          <small>
            {count} characters · Created {date(n.created)} · Edited{" "}
            {date(n.updated)}
          </small>
        </div>
        <div className="pad">
          <div className="row wrap">
            {!n.trashed && (
              <>
                {icon(
                  "Color",
                  <Palette />,
                  () => show(tool === "color" ? "" : "color"),
                  tool === "color",
                )}
                {icon(
                  "Assign labels",
                  <Tag />,
                  () => show(tool === "labels" ? "" : "labels"),
                  tool === "labels",
                )}
                {icon(
                  n.reminder ? "Reschedule" : "Add reminder",
                  <Bell />,
                  () => show(tool === "time" ? "" : "time"),
                  tool === "time",
                )}
                {icon(
                  n.checklist ? "Convert to text" : "Convert to checklist",
                  <ListChecks />,
                  convert,
                )}
              </>
            )}
            {share(n)}
            {actions(n)}
          </div>
          {tool === "color" && (
            <div className="row wrap tools">
              {swatches([n.color], (color) => set({ color }))}
            </div>
          )}
          {tool === "labels" && (
            <div className="row wrap tools">
              {labels.map((t) => (
                <button
                  key={t}
                  aria-pressed={n.labels.includes(t)}
                  onClick={() => set({ labels: toggle(n.labels, t) })}
                >
                  {t}
                </button>
              ))}
              <button onClick={() => addLabel(n)}>
                <Plus />
                New label
              </button>
            </div>
          )}
          {tool === "time" && (
            <div className="row wrap tools">
              <input
                type="datetime-local"
                aria-label="Reminder"
                value={localTime(n.reminder)}
                onChange={(e) =>
                  set({
                    reminder: e.target.value
                      ? new Date(e.target.value).toISOString()
                      : "",
                  })
                }
              />
              {n.reminder && (
                <button onClick={() => set({ reminder: "" })}>
                  <BellOff />
                  Dismiss
                </button>
              )}
              <button onClick={p.notifications}>Enable notifications</button>
            </div>
          )}
          <footer className="row wrap">
            <small className="grow">{p.status}</small>
            <button onClick={p.retry}>Save</button>
            <button className="primary" onClick={close}>
              Done
            </button>
          </footer>
        </div>
      </Modal>
    );
  }
  const narrowed = !!(term || tags.length || palette.length);
  const split = page === "Notes" && shown.some((n) => n.pinned);
  return (
    <div className={"folio " + theme + (drawer ? " drawer" : "")}>
      {drawer && (
        <button
          aria-label="Close navigation"
          className="scrim"
          onClick={() => menu(false)}
        />
      )}
      <aside>
        <div className="row brand">
          <NotebookPen />
          Folio
        </div>
        <nav>
          <button
            onClick={() => {
              if (canLeave()) {
                menu(false);
                open("Folio AI");
              }
            }}
          >
            <Sparkles />
            Ask Folio
          </button>
          {(Object.keys(pages) as Page[]).map((name) => {
            const Icon = pages[name];
            return (
              <button
                key={name}
                className={!area && page === name && !narrowed ? "active" : ""}
                onClick={() => go(name)}
              >
                <Icon />
                {name}
              </button>
            );
          })}
          <button
            className={area === "Day trips" ? "active" : ""}
            onClick={() => navigate("Day trips")}
          >
            <MapPinned />
            Day trips
          </button>
          {p.connected &&
            teamPages
              .filter((name) => name !== "Day trips")
              .map((name, i) => {
                const Icon = [FolderOpen, Users, UserRoundCheck, Send, Share2][
                  i
                ];
                return (
                  <button
                    key={name}
                    className={area === name ? "active" : ""}
                    onClick={() => navigate(name)}
                  >
                    <Icon />
                    {name}
                    {name === "Shared notes" && !!p.team?.invites.length && (
                      <strong>{p.team.invites.length}</strong>
                    )}
                  </button>
                );
              })}
          <div className="row labelhead">
            <button
              aria-label="Labels"
              className="grow"
              onClick={() => open("Labels")}
            >
              Labels <PenLine />
            </button>
            {icon("New label", <Plus />, () => addLabel())}
          </div>
          {labels.map((t) => (
            <button
              key={t}
              className={tags.includes(t) ? "active" : ""}
              onClick={() => go("Notes", [t])}
            >
              <Tag />
              {t}
            </button>
          ))}
          {!labels.length && (
            <button className="muted" onClick={() => addLabel()}>
              <Tag />
              Create a label
            </button>
          )}
        </nav>
        <button onClick={() => open("Settings")}>
          <Settings />
          Settings
        </button>
      </aside>
      <main>
        <header className="row">
          <div className="mobile">
            {icon("Menu", <Menu />, () => menu(!drawer))}
          </div>
          <div className="desktop">
            {icon("Toggle sidebar", <PanelLeft />, () => menu(!drawer))}
          </div>
          <div className="row finder grow">
            <Search />
            <input
              type="search"
              ref={finder}
              aria-label="Search notes"
              placeholder="Search notes"
              value={q}
              onChange={(e) => query(e.target.value)}
              className="grow"
            />
            <kbd>/</kbd>
          </div>
          <button
            className="sync"
            aria-label={"Sync settings · " + p.status}
            onClick={() => open("Settings")}
            title={p.status}
          >
            {p.connected ? <Cloud /> : <CloudOff />}
            <span>{p.status}</span>
          </button>
          {p.team && (
            <button
              className="who"
              aria-label={"Signed in as " + p.team.me.name}
              onClick={() => open("Settings")}
            >
              {p.team.me.photo ? (
                <img
                  referrerPolicy="no-referrer"
                  alt=""
                  src={p.team.me.photo}
                />
              ) : (
                p.team.me.name.slice(0, 1)
              )}
            </button>
          )}
          {!p.connected && (
            <div className="login">
              <button
                className="connect"
                disabled={p.connecting}
                aria-label={
                  p.connecting ? "Signing in…" : "Sign in with Google"
                }
                onClick={() => p.connect()}
              >
                {p.connecting ? (
                  "Signing in…"
                ) : (
                  <>
                    Sign in<span> with Google</span>
                  </>
                )}
              </button>
              <button
                disabled={p.connecting}
                onClick={() => open("Google account")}
              >
                Use email
              </button>
            </div>
          )}
        </header>
        {p.connecting && !p.connected && (
          <p className="login-help" role="status">
            Finish signing in with Google. If the account list freezes, close
            the Google window and choose “Use email”.
          </p>
        )}
        <div className="workspace">
          {area === "Day trips" && !p.connected ? (
            <div className="team">
              <h1>Day trips</h1>
              <Trip
                key="guest"
                initial={blankTrip()}
                onDraft={p.onTripDraft}
                guestDraft={p.guestTrip}
                close={() => go("Notes")}
              />
            </div>
          ) : area && p.connected ? (
            p.team ? (
              <Team
                guestTrip={p.guestTrip}
                clearGuest={() => p.onTripDraft?.(null)}
                team={{ ...p.team, selected }}
                page={area}
                search={q}
                select={select}
              />
            ) : (
              <p role="status">Connecting to shared notes…</p>
            )
          ) : (
            <>
              <div className="row wrap">
                <h1 className="grow">
                  {term
                    ? "Search results"
                    : page === "Notes"
                      ? "All notes"
                      : page}
                </h1>
                <div className="row buttons">
                  <button
                    className="outline"
                    onClick={() => create(true)}
                    aria-label="New checklist"
                    title="New checklist"
                  >
                    <SquareCheck />
                    <span>Checklist</span>
                  </button>
                  <button className="primary" onClick={() => create()}>
                    <Plus />
                    New note
                  </button>
                </div>
              </div>
              <div className="row bar">
                <button
                  className={filters || narrowed ? "active" : ""}
                  onClick={() => filter(!filters)}
                >
                  <SlidersHorizontal />
                  Filter
                </button>
                {!["Recent", "Reminders"].includes(page) && (
                  <select
                    aria-label="Sort notes"
                    value={sort}
                    onChange={(e) => order(e.target.value as typeof sort)}
                  >
                    <option value="updated">Last modified</option>
                    <option value="created">Date created</option>
                  </select>
                )}
                <div className="grow" />
                <div className="row switch">
                  {icon("Grid view", <Grid2X2 />, () => layout(false), !list)}
                  {icon("List view", <List />, () => layout(true), list)}
                </div>
              </div>
              {filters && (
                <div className="tools">
                  <div className="row wrap">
                    {swatches(palette, (c) => setPalette(toggle(palette, c)))}
                  </div>
                  <div className="row wrap">
                    {labels.map((t) => (
                      <button
                        key={t}
                        aria-pressed={tags.includes(t)}
                        onClick={() => setTags(toggle(tags, t))}
                      >
                        <Tag />
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {narrowed && (
                <div className="row wrap tools">
                  {shown.length} results {tags.concat(palette).join(" · ")}{" "}
                  <button onClick={() => go(page)}>
                    Clear all <X />
                  </button>
                </div>
              )}
              {!shown.length && (
                <div className="empty">
                  <Art />
                  <h2>
                    {narrowed
                      ? "No matching notes"
                      : page === "Notes"
                        ? "Your first note starts here"
                        : page === "Trash"
                          ? "Trash is empty"
                          : "No " +
                            page.toLowerCase() +
                            (page === "Reminders" ? "" : " notes")}
                  </h2>
                  <p>
                    {narrowed
                      ? "Try a different search or clear your filters."
                      : page === "Notes"
                        ? "Capture an idea, make a list, or jot down a reminder."
                        : page === "Reminders"
                          ? "Set a reminder in a note to see it here."
                          : ""}
                  </p>
                  {page === "Notes" && !narrowed && (
                    <button className="primary" onClick={() => create()}>
                      <PenLine />
                      Create a note
                    </button>
                  )}
                </div>
              )}
              {split ? (
                <>
                  {section(
                    shown.filter((n) => n.pinned),
                    "Pinned",
                  )}
                  {section(
                    shown.filter((n) => !n.pinned),
                    "Other notes",
                  )}
                </>
              ) : (
                section(shown)
              )}
            </>
          )}
        </div>
      </main>
      {notice && (
        <div className="toast row" role="status">
          {notice.msg}
          {notice.undo && (
            <button
              onClick={() => {
                notice.undo?.();
                tell(undefined);
              }}
            >
              Undo
            </button>
          )}
          {icon("Dismiss message", <X />, () => tell(undefined))}
        </div>
      )}
      {note && editor(note)}
      {panel && (
        <Modal name={panel} close={close}>
          <div className="pad settings">
            <div className="row">
              <h2 className="grow">{panel}</h2>
              {icon("Close", <X />, close)}
            </div>
            {panel === "Folio AI" ? (
              <Assistant
                app={p}
                finish={(id) => {
                  go("Notes");
                  open("");
                  edit(id);
                }}
                showTrip={(id) => navigate("Day trips", id)}
              />
            ) : panel === "Google account" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const email = String(
                    new FormData(e.currentTarget).get("email"),
                  ).trim();
                  if (email && !p.connecting) {
                    close();
                    p.connect(email);
                  }
                }}
              >
                <p>
                  Enter your email so Google can skip the account list. You’ll
                  finish signing in with Google.
                </p>
                <label>
                  Google account email
                  <input
                    className="account-email"
                    type="email"
                    required
                    name="email"
                    autoComplete="email"
                  />
                </label>
                <button className="primary" disabled={p.connecting}>
                  Continue with Google
                </button>
              </form>
            ) : panel === "Labels" ? (
              <>
                {labels.map((t) => (
                  <div key={t} className="row">
                    <span className="grow">{t}</span>
                    {icon("Rename " + t, <PenLine />, () => {
                      const name = prompt("Rename label", t)?.trim();
                      if (name) rename(t, name);
                    })}
                    {icon("Delete " + t, <Trash2 />, () => {
                      if (confirm("Remove this label from all notes?"))
                        rename(t, "");
                    })}
                  </div>
                ))}
                <button onClick={() => addLabel()}>
                  <Plus />
                  New label
                </button>
              </>
            ) : (
              <>
                {p.team && (
                  <p>
                    {p.team.me.name} · {p.team.me.email}
                  </p>
                )}
                <p role="status">{p.status}</p>
                {p.team && p.checkDatabase && (
                  <>
                    <p>
                      Check Firestore with one temporary note. Reopen Folio
                      before the second step. Leave the test note unchanged.
                    </p>
                    <button
                      className="outline"
                      disabled={checking || p.status !== "Saved"}
                      onClick={async () => {
                        setChecking(true);
                        try {
                          setReport(await p.checkDatabase!());
                        } catch {
                          setReport(
                            "Verification incomplete. Check your connection and leave any test note unchanged.",
                          );
                        } finally {
                          setChecking(false);
                        }
                      }}
                    >
                      {checking
                        ? "Checking…"
                        : pendingCheck(p.team.me.uid)
                          ? "Verify and remove test note"
                          : "Start database check"}
                    </button>
                    {report && <p role="status">{report}</p>}
                  </>
                )}
                {p.toggleRemember && (
                  <>
                    <label className="row">
                      <input
                        type="checkbox"
                        checked={p.remember}
                        onChange={p.toggleRemember}
                      />
                      Stay signed in on this device
                    </label>
                    <small>
                      Turn off on a shared device. Disconnect when you finish.
                      Browser privacy settings can limit saved sessions.
                    </small>
                  </>
                )}
                <div className="row wrap">
                  <button
                    className="primary"
                    disabled={p.connecting}
                    onClick={p.connected ? p.disconnect : () => p.connect()}
                  >
                    {p.connected ? "Disconnect" : "Sign in with Google"}
                  </button>
                  {!p.connected && (
                    <button
                      disabled={p.connecting}
                      onClick={() => open("Google account")}
                    >
                      Use email
                    </button>
                  )}
                  <button disabled={p.connecting} onClick={p.retry}>
                    Retry
                  </button>
                </div>
                <label className="row">
                  <input
                    type="checkbox"
                    checked={p.persistent}
                    onChange={p.toggleDrafts}
                  />
                  Keep drafts on this device
                </label>
                <button onClick={p.notifications}>
                  <Bell />
                  Enable notifications
                </button>
                <label className="row">
                  Appearance
                  <select
                    value={theme}
                    onChange={(e) => {
                      setTheme(e.target.value);
                      try {
                        localStorage.setItem("folio-theme", e.target.value);
                      } catch {
                        /* session only */
                      }
                    }}
                  >
                    <option value="system">System</option>
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </label>
                <h3>Backup & transfer</h3>
                <div className="row wrap">
                  <button onClick={() => download(data, "json")}>
                    <Download />
                    Export JSON
                  </button>
                  <button onClick={() => download(data, "csv")}>
                    <Download />
                    Export CSV
                  </button>
                </div>
                <label className="row wrap">
                  <Upload />
                  Import JSON
                  <input
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void load(file);
                      e.target.value = "";
                    }}
                  />
                </label>
                <h3>Keyboard shortcuts</h3>
                <p>
                  N · New note &nbsp; C · Checklist &nbsp; / · Search &nbsp; Esc
                  · Close
                </p>
              </>
            )}
          </div>
        </Modal>
      )}
      {p.conflict && (
        <Modal name="Sync conflict" close={() => {}}>
          <div className="pad">
            <h2>Sync conflict</h2>
            <p>
              Choose which version to keep. This replaces the conflicting
              changes.
            </p>
            <div className="row wrap">
              <button onClick={() => download(data, "json")}>
                Back up JSON
              </button>
              <button onClick={() => p.resolve(true)}>Keep local</button>
              <button onClick={() => p.resolve(false)}>Keep remote</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
