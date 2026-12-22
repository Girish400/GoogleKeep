import { useState } from "react";
import {
  ArrowLeft,
  Users,
  Plus,
  Trash2,
  Pencil,
  History,
  Mail,
  CheckCheck,
} from "lucide-react";
import type {
  TeamState,
  TeamPage,
  Board,
  Task,
  Person,
  Invite,
} from "./teamModel";
import { avatar } from "./teamModel";
import "./team.css";
import Trip from "./Trip";
import { blankTrip, today, type TripData } from "./tripModel";

function Avatar({ person: p }: { person: Person }) {
  const [failed, set] = useState(false);
  return (
    <span className="team-face" title={p.name || p.email}>
      {avatar(p.photo) && !failed ? (
        <img
          src={avatar(p.photo)}
          referrerPolicy="no-referrer"
          alt=""
          onError={() => set(true)}
        />
      ) : (
        (p.name || p.email).slice(0, 1).toUpperCase()
      )}
    </span>
  );
}
function who(board: Board, id: string) {
  const p = board.people.find((p) => p.uid === id);
  return p?.name || p?.email || (id ? "Former member" : "Unassigned");
}
function matches(search: string, ...values: string[]) {
  return values.join(" ").toLowerCase().includes(search.trim().toLowerCase());
}
function Progress({ board }: { board: Board }) {
  const done = board.tasks.filter((t) => t.done).length;
  return board.tasks.length ? (
    <div className="row">
      <progress
        aria-label="Task progress"
        className="grow"
        value={done}
        max={board.tasks.length}
      />
      <small>
        {done} of {board.tasks.length} done
      </small>
    </div>
  ) : null;
}
function useAction() {
  const [error, set] = useState("");
  const [busy, wait] = useState(false);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    wait(true);
    set("");
    try {
      await action();
    } catch (e) {
      set(e instanceof Error ? e.message : "Could not save. Try again.");
    } finally {
      wait(false);
    }
  }
  return { run, busy, alert: error ? <p role="alert">{error}</p> : null };
}
type Context = { board: Board; team: TeamState };
function TaskForm({
  board,
  team,
  old = null,
  close,
}: { old?: Task | null; close?: () => void } & Context) {
  const [query, filter] = useState("");
  const [id, choose] = useState(
    board.people.some((p) => p.uid === old?.assignee) ? old!.assignee : "",
  );
  const { run, busy, alert } = useAction();
  return (
    <form
      className="team-compose"
      onChange={(e) => {
        e.currentTarget.dataset.unsaved = "true";
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const text = String(data.get("text")).trim();
        if (text)
          void run(async () => {
            await team.task(board, old, {
              text,
              assignee: id,
              due: String(data.get("due")),
              done: old?.done || false,
            });
            form.reset();
            delete form.dataset.unsaved;
            filter("");
            choose("");
            close?.();
          });
      }}
    >
      <fieldset disabled={busy}>
        <input
          required
          name="text"
          maxLength={2000}
          pattern=".*\S.*"
          aria-label={old ? "Task name" : "New task"}
          placeholder="What needs doing?"
          defaultValue={old?.text}
        />
        <div className="row wrap">
          <label>
            Find a person
            <input
              type="search"
              placeholder="Name or email"
              value={query}
              onChange={(e) => filter(e.target.value)}
            />
          </label>
          <label>
            Assign to
            <select value={id} onChange={(e) => choose(e.target.value)}>
              <option value="">Unassigned</option>
              {id && !board.people.some((p) => p.uid === id) && (
                <option value={id}>Former member</option>
              )}
              {board.people
                .filter((p) => id === p.uid || matches(query, p.name, p.email))
                .map((p) => (
                  <option key={p.uid} value={p.uid}>
                    {p.name} {p.email}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Due date
            <input name="due" type="date" defaultValue={old?.due} />
          </label>
        </div>
        <div className="row wrap">
          <button className="primary">{old ? "Save task" : "Add task"}</button>
          {close && (
            <button type="button" onClick={close}>
              Cancel
            </button>
          )}
        </div>
      </fieldset>
      {alert}
    </form>
  );
}
function TaskRow({ board, team, task: t }: { task: Task } & Context) {
  const [draft, set] = useState<Task | null>(null);
  const { run, busy, alert } = useAction();
  const role = board.people.find((p) => p.uid === team.me.uid)?.role;
  const readOnly = !role || role === "viewer";
  const person = board.people.find((p) => p.uid === t.assignee);
  return draft ? (
    <TaskForm board={board} team={team} old={draft} close={() => set(null)} />
  ) : (
    <div className="team-item">
      <div className="row">
        <input
          type="checkbox"
          aria-label={t.text}
          checked={t.done}
          disabled={busy || readOnly}
          onChange={() =>
            void run(() =>
              team.task(board, t, {
                text: t.text,
                assignee: person ? t.assignee : "",
                due: t.due,
                done: !t.done,
              }),
            )
          }
        />
        <div className="grow">
          <span className={t.done ? "line-through" : ""}>{t.text}</span>
          <div className="row wrap muted">
            {person && <Avatar person={person} />}
            {who(board, t.assignee)}
            {t.due && <time dateTime={t.due}>Due {t.due}</time>}
          </div>
          <small>
            {t.assignedBy && "Assigned by " + who(board, t.assignedBy)}
            {t.done &&
              t.completedBy &&
              " · Completed by " + who(board, t.completedBy)}
          </small>
        </div>
        {!readOnly && (
          <>
            <button disabled={busy} title="Edit task" onClick={() => set(t)}>
              <Pencil />
            </button>
            <button
              disabled={busy}
              title="Delete task"
              onClick={() =>
                confirm("Delete this task for everyone?") &&
                void run(() => team.removeTask(board, t))
              }
            >
              <Trash2 />
            </button>
          </>
        )}
      </div>
      {alert}
    </div>
  );
}
function Members({ board, team }: { board: Board; team: TeamState }) {
  const { run, busy, alert } = useAction();
  const owner = team.me.uid === board.owner;
  return (
    <section className="team-panel">
      <h2>People</h2>
      {board.people.map((p) => (
        <div className="row team-item" key={p.uid}>
          <Avatar person={p} />
          <div className="grow">
            {p.name}
            {p.uid === team.me.uid && " (you)"}
            <div className="muted">
              {p.email} · {p.role}
            </div>
          </div>
          {owner && p.uid !== team.me.uid && (
            <button
              disabled={busy}
              onClick={() =>
                confirm("Remove this person’s access?") &&
                void run(() => team.remove(board, p))
              }
            >
              Remove
            </button>
          )}
        </div>
      ))}
      {owner && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = new FormData(form);
              void run(async () => {
                await team.invite(
                  board,
                  String(data.get("email")).trim(),
                  data.get("role") === "editor" ? "editor" : "viewer",
                );
                form.reset();
              });
            }}
          >
            <fieldset disabled={busy}>
              <label>
                Google account email
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="name@example.com"
                />
              </label>
              <div className="row wrap">
                <select className="grow" name="role" aria-label="Access">
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                </select>
                <button className="primary">
                  <Mail /> Invite
                </button>
              </div>
              <small>
                Invitations appear in Folio under Shared notes. No email is
                sent.
              </small>
            </fieldset>
          </form>
          {board.invites.map((i) => (
            <div className="row team-item" key={i.id}>
              <div className="grow">
                {i.email}
                <div className="muted">Pending · {i.role}</div>
              </div>
              <button
                disabled={busy}
                onClick={() => void run(() => team.cancel(i))}
              >
                Cancel invite
              </button>
            </div>
          ))}
        </>
      )}
      {alert}
    </section>
  );
}
function Detail({
  team,
  board,
  search,
  back,
}: Context & { search: string; back: () => void }) {
  const role = board.people.find((p) => p.uid === team.me.uid)?.role;
  const [draft, set] = useState<{
    base: Board;
    title: string;
    content: string;
  } | null>(null);
  const { run, busy, alert } = useAction();
  const tasks = board.tasks.filter((t) =>
    matches(search, t.text, who(board, t.assignee), t.due),
  );
  return (
    <>
      <div className="row wrap">
        <button
          onClick={() => {
            if (
              (!draft &&
                !document.querySelector(".team [data-unsaved=true]")) ||
              confirm("Discard unsaved edits?")
            )
              back();
          }}
        >
          <ArrowLeft /> Back
        </button>
        <small>{role}</small>
      </div>
      <div className="team-layout">
        <div>
          {board.trip ? (
            <Trip
              key={board.id}
              initial={{
                ...board.trip,
                title: board.title,
                notes: board.content,
              }}
              readOnly={!role || role === "viewer"}
              save={(trip) =>
                team.edit(board, {
                  title: trip.title,
                  content: trip.notes,
                  trip,
                })
              }
            />
          ) : (
            <section className="team-panel">
              {!role || role === "viewer" ? (
                <>
                  <h1>{board.title || "Untitled"}</h1>
                  <p className="whitespace-pre-wrap">{board.content}</p>
                </>
              ) : (
                <form
                  data-unsaved={!!draft}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (draft)
                      void run(async () => {
                        await team.edit(draft.base, {
                          title: draft.title,
                          content: draft.content,
                        });
                        set(null);
                      });
                  }}
                >
                  <fieldset disabled={busy}>
                    <input
                      className="team-title"
                      maxLength={500}
                      aria-label="Note title"
                      placeholder="Untitled"
                      value={draft?.title ?? board.title}
                      onChange={(e) =>
                        set({
                          base: board,
                          ...(draft || { content: board.content }),
                          title: e.target.value,
                        })
                      }
                    />
                    <textarea
                      maxLength={45000}
                      rows={5}
                      aria-label="Note text"
                      placeholder="Write a shared note…"
                      value={draft?.content ?? board.content}
                      onChange={(e) =>
                        set({
                          base: board,
                          ...(draft || { title: board.title }),
                          content: e.target.value,
                        })
                      }
                    />
                    {draft && (
                      <div className="row wrap">
                        <button className="primary">Save changes</button>
                        <button type="button" onClick={() => set(null)}>
                          Discard
                        </button>
                      </div>
                    )}
                  </fieldset>
                </form>
              )}
              {alert}
            </section>
          )}
          <section className="team-panel">
            <h2>Tasks</h2>
            <Progress board={board} />
            {tasks.map((t) => (
              <TaskRow key={t.id} task={t} board={board} team={team} />
            ))}
            {!tasks.length && (
              <small>{search ? "No matching tasks" : "No tasks yet"}</small>
            )}
            {role && role !== "viewer" && (
              <TaskForm board={board} team={team} />
            )}
          </section>
        </div>
        <div>
          <Members board={board} team={team} />
          <section className="team-panel">
            <h2 className="row">
              <History /> Activity
            </h2>
            {board.history.map((h) => (
              <div className="team-item" key={h.id}>
                <strong>{who(board, h.actor)}</strong> {h.action}
                <div className="muted">
                  {h.at && new Date(h.at).toLocaleString()}
                </div>
              </div>
            ))}
            {!board.history.length && <small>No activity yet</small>}
          </section>
          {role === "owner" && (
            <button
              disabled={busy}
              onClick={() =>
                confirm(
                  "Remove this shared note for everyone? Tasks, membership and history remain stored but inaccessible through the note.",
                ) &&
                void run(async () => {
                  await team.destroy(board);
                  back();
                })
              }
            >
              <Trash2 /> {board.trip ? "Delete trip" : "Delete shared note"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
function Invitation({ team, invite: i }: { team: TeamState; invite: Invite }) {
  const { run, busy, alert } = useAction();
  return (
    <div className="team-panel">
      <div className="row wrap">
        <Mail />
        <p className="grow">
          {i.senderEmail} invited you to join a shared note as{" "}
          {i.role === "editor" ? "an editor" : "a viewer"}. Accepting shares
          your name, Google email and profile picture with the other members.
        </p>
        <button
          className="primary"
          disabled={busy}
          onClick={() => void run(() => team.respond(i, true))}
        >
          Accept
        </button>
        <button
          disabled={busy}
          onClick={() => void run(() => team.respond(i, false))}
        >
          Decline
        </button>
      </div>
      {alert}
    </div>
  );
}
export default function Team({
  team,
  page,
  search,
  select,
  guestTrip,
  clearGuest,
}: {
  guestTrip?: TripData;
  clearGuest?: () => void;
  team: TeamState;
  page: TeamPage;
  search: string;
  select: (id: string) => void;
}) {
  const { busy, run, alert } = useAction();
  const me = team.me.uid;
  const selected = team.boards.find((b) => b.id === team.selected);
  const trips = page === "Day trips";
  const notes = trips || page === "Shared notes" || page === "Shared with me";
  const people = page === "Collaborators";
  const boards = team.boards.filter((b) =>
    trips ? !!b.trip : page !== "Shared with me" || b.owner !== me,
  );
  if (trips) {
    const date = today();
    boards.sort((a, b) => {
      const x = a.trip!.date,
        y = b.trip!.date;
      if (x < date !== y < date) return x < date ? 1 : -1;
      return x < date ? y.localeCompare(x) : x.localeCompare(y);
    });
  }
  const cards = (selected ? [] : boards)
    .map((b) => {
      const tasks = b.tasks.filter(
        (t) =>
          (page === "My tasks"
            ? t.assignee === me
            : t.assignedBy === me && !!t.assignee) &&
          matches(search, b.title, t.text, who(b, t.assignee), t.due),
      );
      const members = b.people.filter(
        (p) => p.uid !== me && matches(search, b.title, p.email, p.name),
      );
      if (
        notes
          ? !matches(
              search,
              b.title,
              b.content,
              ...(b.trip
                ? [
                    b.trip.date,
                    b.trip.origin,
                    ...b.trip.stops.map((s) => s.place + " " + s.details),
                    ...b.trip.meals.map((m) =>
                      [m.meal, m.menu, m.place, m.diet].join(" "),
                    ),
                  ]
                : []),
              ...b.people.map((p) => p.name + " " + p.email),
              ...b.tasks.map((t) => t.text + " " + t.due),
            )
          : people
            ? !members.length
            : !tasks.length
      )
        return null;
      return (
        <section key={b.id} className="team-panel">
          <button className="headline" onClick={() => select(b.id)}>
            {b.title || "Untitled"}
          </button>
          {notes ? (
            <>
              {b.trip ? (
                <>
                  <strong>Day trip · {b.trip.date}</strong>
                  <p className="team-preview">
                    {b.trip.stops.map((s) => s.place).join(" → ")}
                  </p>
                  <small>
                    {b.trip.stops.length} stops · {b.trip.meals.length} meals
                  </small>
                </>
              ) : (
                <p className="team-preview">{b.content || "Empty note"}</p>
              )}
              <Progress board={b} />
              <div className="row wrap">
                {b.people.slice(0, 4).map((p) => (
                  <Avatar key={p.uid} person={p} />
                ))}
                <small>
                  {b.people.length}{" "}
                  {b.people.length === 1 ? "member" : "members"} ·{" "}
                  {who(b, b.owner)} owns this note
                </small>
              </div>
            </>
          ) : people ? (
            members.map((p) => (
              <div className="team-item row" key={p.uid}>
                <Avatar person={p} />
                <div className="grow">
                  {p.name}
                  <div className="muted">
                    {p.email} · {p.role}
                  </div>
                </div>
              </div>
            ))
          ) : (
            tasks.map((t) => (
              <TaskRow key={t.id} board={b} team={team} task={t} />
            ))
          )}
        </section>
      );
    })
    .filter(Boolean);
  return (
    <div className="team">
      {team.error && <p role="alert">{team.error}</p>}
      {alert}
      {trips && team.selected === "new" ? (
        <Trip
          key="new"
          initial={blankTrip()}
          guestDraft={guestTrip}
          close={() => {
            if (
              !document.querySelector(".team [data-unsaved=true]") ||
              confirm("Discard this trip?")
            ) {
              clearGuest?.();
              select("");
            }
          }}
          save={async (trip) => {
            const id = await team.create(undefined, trip);
            clearGuest?.();
            select(id);
          }}
        />
      ) : selected ? (
        <Detail
          key={selected.id}
          team={team}
          board={selected}
          search={search}
          back={() => select("")}
        />
      ) : (
        <>
          <div className="row wrap">
            <h1 className="grow">{page}</h1>
            {trips && (
              <button className="primary" onClick={() => select("new")}>
                <Plus />
                New trip
              </button>
            )}
            {page === "Shared notes" && (
              <button
                disabled={busy}
                className="primary"
                onClick={() =>
                  void run(async () => select(await team.create()))
                }
              >
                <Plus /> New shared note
              </button>
            )}
          </div>
          {notes &&
            !trips &&
            team.invites.map((i) => (
              <Invitation key={i.id} invite={i} team={team} />
            ))}
          {cards.length ? (
            <div className={notes || people ? "cards" : "team-list"}>
              {cards}
            </div>
          ) : (
            <div className="empty">
              {notes || people ? <Users /> : <CheckCheck />}
              <h2>
                {search
                  ? "No matches"
                  : {
                      "Day trips": "No trips planned yet",
                      "My tasks": "No tasks assigned to you yet",
                      "Assigned by me": "No tasks assigned by you yet",
                      "Shared with me": "No notes shared with you yet",
                      "Shared notes": "No shared notes yet",
                      Collaborators: "No collaborators yet",
                    }[page]}
              </h2>
              {!search && trips && (
                <p>
                  Plan your stops and meals. Only you can see your trip until
                  you invite someone.
                </p>
              )}
              {!search && page === "Shared notes" && (
                <p>Create a shared note to invite people and assign tasks.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
