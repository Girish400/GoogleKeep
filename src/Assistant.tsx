import { useEffect, useRef, useState } from "react";
import { Mic, Send, Volume2 } from "lucide-react";
import { type Props, labelsSchema } from "./model";
import { today, type TripData } from "./tripModel";
import { reply, draftNote, draftTrip, endpoint, contextFor } from "./aiModel";
import type { z } from "zod";
import "./assistant.css";

const starts = [
  [
    "Notes",
    "Summarize the selected notes. Suggest labels and a reminder, find duplicates and extract a checklist. ",
  ],
  ["Find", "Which selected notes refer to "],
  [
    "Day trip",
    "Plan a day trip with stops, meals, packing, task suggestions and cost per person. Destination, date, adults, children and budget: ",
  ],
  [
    "Food",
    "Plan meals, portions, prep and shopping quantities. Adults, children, allergies and diets: ",
  ],
  [
    "Team",
    "Review overdue and unassigned work. Suggest balanced assignments and extract meeting actions. ",
  ],
  [
    "Expenses",
    "Summarize expenses, split costs and suggest savings. Group size: ",
  ],
  [
    "Catch up",
    "Give me a daily and weekly summary of activity and outstanding work. ",
  ],
];
type Voice = {
  start: () => void;
  abort: () => void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onend: () => void;
  onerror: () => void;
};
const speech = window as Window & {
  SpeechRecognition?: new () => Voice;
  webkitSpeechRecognition?: new () => Voice;
};
const Recognition = speech.SpeechRecognition || speech.webkitSpeechRecognition;
const headers = { "X-Folio": "1", "Content-Type": "application/json" };
export default function Assistant({
  app,
  finish,
  showTrip,
}: {
  app: Props;
  finish: (id: string) => void;
  showTrip: (id: string) => void;
}) {
  const [prompt, setPrompt] = useState(""),
    [ids, choose] = useState<string[]>([]),
    [shared, setShared] = useState(""),
    [web, setWeb] = useState(false);
  const [status, setStatus] = useState("Checking local service…"),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<z.infer<typeof reply>>(),
    [applied, setApplied] = useState<number[]>([]);
  const [listening, listen] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null),
    voice = useRef<Voice | null>(null);
  const request = useRef<AbortController | null>(null);
  const team = app.team,
    board = team?.boards.find((b) => b.id === shared && !b.deleted);
  const editable = board?.people.some(
    (p) => p.uid === team?.me.uid && p.role !== "viewer",
  );
  const d = answer?.draft;
  const sourceBoard = useRef(board);
  const members = useRef<string[]>([]);
  const context = contextFor(app.data.notes, ids, board, team?.me.uid);
  function reset() {
    setAnswer(undefined);
    setApplied([]);
    fail("");
  }
  useEffect(() => {
    const cancel = new AbortController();
    fetch(endpoint + "/status", { headers, signal: cancel.signal })
      .then((r) => r.json())
      .then((v) =>
        setStatus(
          v.configured
            ? v.remaining + " local requests left today"
            : "Local service connected. Configure the OpenAI key on this PC to generate.",
        ),
      )
      .catch(() =>
        setStatus(
          "Start the Folio AI service on this PC, then allow local network access.",
        ),
      );
    return () => {
      cancel.abort();
      request.current?.abort();
      voice.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);
  function dictate() {
    if (!Recognition) return;
    if (listening) {
      voice.current?.abort();
      return;
    }
    const mic = new Recognition();
    voice.current = mic;
    mic.onresult = (e) =>
      setPrompt((p) =>
        (p + " " + e.results[0][0].transcript).trim().slice(0, 3500),
      );
    mic.onend = () => listen(false);
    mic.onerror = () => {
      listen(false);
      fail(
        "Voice input unavailable. Check microphone access or type your question.",
      );
    };
    listen(true);
    mic.start();
  }
  async function ask() {
    if (!prompt.trim() || busy) return;
    const sources = d ? [...context, JSON.stringify({ previous: d })] : context;
    if (sources.join("").length > 22000) {
      fail("Select fewer notes or start a new conversation.");
      return;
    }
    const sentMembers = board?.people.map((p) => p.uid) || [];
    setBusy(true);
    fail("");
    const controller = new AbortController();
    request.current = controller;
    try {
      const res = await fetch(endpoint + "/ask", {
        method: "POST",
        headers,
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(100000),
        ]),
        body: JSON.stringify({
          request: prompt,
          context: sources,
          web,
          today: today(),
        }),
      });
      if (!res.ok) {
        fail(
          res.status === 503
            ? "OpenAI key missing on this PC."
            : res.status === 429
              ? "Daily request limit reached."
              : res.status === 422
                ? "Shorten your request or context."
                : "Generation failed. Check the local service and model access.",
        );
        return;
      }
      const value = reply.parse(await res.json());
      setStatus(value.remaining + " local requests left today");
      sourceBoard.current = board;
      members.current = sentMembers;
      setAnswer(value);
      setApplied([]);
      setPrompt("");
    } catch {
      fail(
        "Could not get a draft. Check the local service or try a shorter request.",
      );
    } finally {
      setBusy(false);
    }
  }
  function save(list: boolean) {
    if (!d) return;
    try {
      const note = draftNote(d, list);
      const labels = labelsSchema.parse([
        ...new Set([...app.data.labels, ...note.labels]),
      ]);
      app.change({ labels, notes: [note, ...app.data.notes] });
      finish(note.id);
    } catch {
      fail(
        "Check the suggested reminder, labels or length. Ask for a revision.",
      );
    }
  }
  async function commit(action: () => Promise<void>) {
    setBusy(true);
    fail("");
    try {
      await action();
    } catch {
      fail("Could not save. Check access and the draft, then retry.");
    } finally {
      setBusy(false);
    }
  }
  let trip: TripData | undefined;
  if (d?.trip)
    try {
      trip = draftTrip(d);
    } catch {
      trip = undefined;
    }
  const total = trip
    ? [...trip.stops, ...trip.meals].reduce(
        (v, row) => v + Math.round(Number(row.cost) * 100),
        0,
      ) / 100
    : 0;
  return (
    <div className="assistant">
      <small role="status">{status}</small>
      <fieldset disabled={busy}>
        <div className="row wrap">
          {starts.map(([name, text]) => (
            <button
              key={name}
              onClick={() => {
                setPrompt(text);
                input.current?.focus();
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <details>
          <summary>
            Include notes or a shared plan ({ids.length + (board ? 1 : 0)})
          </summary>
          <div className="ai-selection">
            {app.data.notes
              .filter((n) => !n.trashed)
              .map((n) => (
                <label key={n.id}>
                  <input
                    type="checkbox"
                    checked={ids.includes(n.id)}
                    disabled={ids.length >= 14 && !ids.includes(n.id)}
                    onChange={() => {
                      reset();
                      choose(
                        ids.includes(n.id)
                          ? ids.filter((id) => id !== n.id)
                          : [...ids, n.id],
                      );
                    }}
                  />{" "}
                  {n.title || n.content.slice(0, 36) || "Untitled"}
                </label>
              ))}
          </div>
          {team && (
            <select
              aria-label="Shared context"
              value={shared}
              onChange={(e) => {
                reset();
                setShared(e.target.value);
              }}
            >
              <option value="">No shared plan</option>
              {team.boards
                .filter((b) => !b.deleted)
                .map((b) => (
                  <option value={b.id} key={b.id}>
                    {b.title || "Untitled"}
                  </option>
                ))}
            </select>
          )}
          {board && (
            <p>
              {board.people
                .map((p, i) => "M" + (i + 1) + " · " + p.name)
                .join(", ")}
            </p>
          )}
        </details>
        <textarea
          ref={input}
          maxLength={3500}
          aria-label="Ask Folio"
          placeholder={
            d ? "Ask for changes…" : "What would you like to plan or find?"
          }
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <label>
          <input
            type="checkbox"
            checked={web}
            onChange={(e) => setWeb(e.target.checked)}
          />{" "}
          Search the web for current information
        </label>
        <small>
          Your question, selected content, member names and previous draft go to
          OpenAI via this PC. Voice uses your browser’s speech service. Verify
          dates, prices and allergies.
        </small>
        <div className="row wrap">
          {Recognition && (
            <button onClick={dictate}>
              <Mic />
              {listening ? "Stop" : "Dictate"}
            </button>
          )}
          {d && (
            <button
              onClick={() => {
                reset();
                setPrompt("");
              }}
            >
              Start over
            </button>
          )}
          <button
            className="primary"
            disabled={!prompt.trim() || listening}
            onClick={ask}
          >
            <Send />
            {busy ? "Working…" : "Ask Folio"}
          </button>
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      {answer && d && (
        <fieldset disabled={busy} className="ai-preview">
          <h3>{d.title}</h3>
          <p>{d.body}</p>
          {Object.entries(answer.sources || {}).map(
            ([url, title]) =>
              url.startsWith("https://") && (
                <a href={url} key={url} rel="noreferrer" target="_blank">
                  {title}
                </a>
              ),
          )}
          <small>{[...d.labels, d.reminder].filter(Boolean).join(" · ")}</small>
          {d.items.map((x, i) => (
            <div key={i}>□ {x}</div>
          ))}
          {trip && (
            <>
              <h3>
                {trip.date} · {trip.origin}
              </h3>
              {[...trip.stops, ...trip.meals]
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((row, i) => (
                  <p key={i}>
                    {row.time} · {row.place}{" "}
                    {"menu" in row
                      ? [row.meal, row.menu, row.diet].join(" ")
                      : row.details}{" "}
                    {row.cost}
                  </p>
                ))}
              <b>
                Estimated {trip.currency} {total.toFixed(2)}{" "}
                {trip.budget && " / " + trip.budget}
              </b>
            </>
          )}
          {d.trip && !trip && (
            <p>
              Incomplete itinerary. Ask for valid dates, times, currency and
              amounts.
            </p>
          )}
          {d.tasks.map((task, i) => {
            const assignee = members.current.find(
              (_, j) => "M" + (j + 1) === task.member,
            );
            const person = board?.people.find((p) => p.uid === assignee);
            return (
              <div key={i} className="row wrap">
                <span className="grow">
                  {task.text} · {person?.name || "Unassigned"} {task.due}
                </span>
                {team && editable && board && (
                  <button
                    disabled={applied.includes(i) || (!!task.member && !person)}
                    onClick={() =>
                      commit(async () => {
                        await team.task(board, null, {
                          text: task.text,
                          due: task.due,
                          done: false,
                          assignee: person?.uid || "",
                        });
                        setApplied((old) => [...old, i]);
                      })
                    }
                  >
                    {applied.includes(i) ? "Added" : "Add task"}
                  </button>
                )}
              </div>
            );
          })}
          <div className="row wrap">
            {window.speechSynthesis && (
              <button
                onClick={() => {
                  speechSynthesis.cancel();
                  speechSynthesis.speak(
                    new SpeechSynthesisUtterance(
                      [d.title, d.body, ...d.items].join(". "),
                    ),
                  );
                }}
              >
                <Volume2 />
                Read aloud
              </button>
            )}
            <button className="outline" onClick={() => save(false)}>
              Save as note
            </button>
            {!!d.items.length && (
              <button className="outline" onClick={() => save(true)}>
                Save checklist
              </button>
            )}
            {trip && team && board?.trip && editable && (
              <button
                className="outline"
                onClick={() =>
                  commit(async () => {
                    if (
                      !confirm(
                        "Replace this shared trip’s itinerary, meals, budget and notes with the preview?",
                      )
                    )
                      return;
                    if (
                      !sourceBoard.current ||
                      sourceBoard.current.id !== board.id
                    )
                      throw Error();
                    await team.edit(sourceBoard.current, {
                      title: trip.title,
                      content: trip.notes,
                      trip,
                    });
                    showTrip(board.id);
                  })
                }
              >
                Update selected trip
              </button>
            )}
            {trip &&
              (team ? (
                <button
                  className="primary"
                  onClick={() =>
                    commit(async () =>
                      showTrip(await team.create(undefined, trip)),
                    )
                  }
                >
                  Create trip
                </button>
              ) : (
                <small>Sign in to save trips.</small>
              ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}
