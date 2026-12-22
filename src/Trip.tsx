import { useState } from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { type TripData, newStop, validateTrip } from "./tripModel";
import FoodPlan from "./FoodPlan";
import "./trip.css";

type Props = {
  initial: TripData;
  save?: (data: TripData) => Promise<void>;
  readOnly?: boolean;
  close?: () => void;
  guestDraft?: TripData;
  onDraft?: (data: TripData | null) => void;
};

function Landscape() {
  return (
    <svg aria-hidden="true" viewBox="0 0 420 128" className="trip-land">
      <circle fill="#f8bd70" cx="295" cy="56" r="38" />
      <path
        fill="#a1c2ac"
        d="M52 128 167 49 188 59 228 26 299 82 365 40 420 66V128Z"
      />
      <path fill="#f9f8ec" d="m200 49 28-23 36 29-24-10-9 8-9-12Z" />
      <path fill="#639889" d="M36 128Q148 49 215 84T420 37V128Z" />
      <path
        fill="#ffdfab"
        d="M120 128Q154 108 251 104T248 91Q370 99 278 110T252 128Z"
      />
      <path
        fill="#26564c"
        d="M223 128Q352 101 420 66V128ZM0 128Q57 82 159 128Z"
      />
      {[68, 93, 342, 371, 403].map((x, i) => (
        <path
          key={x}
          fill="#26564c"
          transform={`translate(${x} ${[119, 120, 112, 104, 92][i]}) scale(${[0.8, 1, 0.65, 1, 1.3][i]})`}
          d="M-3 3V-9H-18L-8-28H-14L-5-45H-10L0-68 10-45H5L14-28H8L18-9H3V3Z"
        />
      ))}
      <path
        d="M121 39q6-2 10 4 4-7 11-7m5-14q6-1 9 4 3-6 9-6"
        fill="none"
        stroke="#467365"
        strokeWidth="2"
      />
    </svg>
  );
}

function cents(value: string) {
  return Math.round((Number(value) || 0) * 100);
}

export default function Trip({
  initial,
  save,
  close,
  readOnly = false,
  guestDraft,
  onDraft,
}: Props) {
  const [draft, setDraft] = useState(guestDraft ?? initial);
  const [editing, setEditing] = useState(!initial.title || !!guestDraft);
  const [persist, setPersist] = useState(() => save);
  const [dirty, setDirty] = useState(!!guestDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const guest = !save && !readOnly;
  const edit = editing && !readOnly;
  const data = edit || guest ? draft : initial;
  const { title, date, origin, notes, budget, currency, stops } = data;
  const total = [...stops, ...data.meals].reduce(
    (sum, s) => sum + cents(s.cost),
    0,
  );
  const left = cents(budget) - total;
  const formatter = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  });
  const money = (amount: number) => formatter.format(amount / 100);
  const balance = budget
    ? `${money(Math.abs(left))} ${left < 0 ? "over budget" : "remaining"}`
    : "";
  function update(changes: Partial<TripData>) {
    const next = { ...draft, ...changes };
    setDraft(next);
    setDirty(true);
    setError("");
    onDraft?.(next);
  }

  async function submit() {
    if (busy || !edit) return;
    try {
      const clean = validateTrip(data);
      if (persist) {
        setBusy(true);
        await persist(clean);
        setDirty(false);
        onDraft?.(null);
      } else {
        setDraft(clean);
        onDraft?.(clean);
      }
      setEditing(false);
      setError("");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not save. Your edits are still here.",
      );
    } finally {
      setBusy(false);
    }
  }

  function download() {
    const lines = [
      title,
      date,
      origin && "From " + origin,
      "",
      ...stops.map((s) =>
        [s.time, s.place, s.details, s.cost && money(cents(s.cost))]
          .filter(Boolean)
          .join("  ·  "),
      ),
      ...(data.meals.length
        ? [
            "",
            "Food plan",
            ...data.meals.map((m) =>
              [
                m.time,
                m.meal,
                m.menu,
                m.place,
                m.diet,
                m.cost && money(cents(m.cost)),
              ]
                .filter(Boolean)
                .join("  ·  "),
            ),
          ]
        : []),
      "",
      currency + " total " + money(total),
      budget && "Budget " + money(cents(budget)),
      balance,
      "",
      notes,
    ];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }),
    );
    link.download = `itinerary-${date}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    if (guest) setDirty(false);
  }

  return (
    <section className="trip team-panel">
      <div className="trip-banner">
        <Landscape />
        <div>
          <small>DAY TRIP</small>
          <h2>
            {edit
              ? initial.title
                ? "Edit itinerary"
                : "Plan your day"
              : title}
          </h2>
          {!edit && (
            <p>
              {new Date(date + "T12:00").toLocaleDateString(undefined, {
                dateStyle: "full",
              })}
              {origin && " · From " + origin}
            </p>
          )}
        </div>
      </div>
      {guest && (
        <p className="trip-hint">
          Preview and download your itinerary here. Sign in with Google to save
          it to the cloud and share it.
        </p>
      )}
      <form
        noValidate
        data-unsaved={dirty && !readOnly}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {edit ? (
          <fieldset disabled={busy}>
            <div className="row wrap">
              <label className="trip-wide">
                Trip title
                <input
                  required
                  placeholder="A day in the hills"
                  value={title}
                  maxLength={160}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
              <label>
                Date
                <input
                  required
                  type="date"
                  value={date}
                  onChange={(e) => update({ date: e.target.value })}
                />
              </label>
            </div>
            <div className="row wrap">
              <label className="trip-wide">
                Starting point
                <input
                  placeholder="Optional"
                  value={origin}
                  maxLength={240}
                  onChange={(e) => update({ origin: e.target.value })}
                />
              </label>
              <label>
                Budget
                <input
                  inputMode="decimal"
                  placeholder="Optional"
                  value={budget}
                  onChange={(e) => update({ budget: e.target.value })}
                />
              </label>
              <label className="trip-short">
                Currency
                <select
                  value={currency}
                  onChange={(e) => update({ currency: e.target.value })}
                >
                  {["USD", "EUR", "GBP", "INR", "CAD", "AUD"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <h3>Itinerary</h3>
            <ol>
              {stops.map((stop, i) => {
                const change = (field: string, value: string) =>
                  update({
                    stops: stops.map((s) =>
                      s === stop ? { ...s, [field]: value } : s,
                    ),
                  });
                return (
                  <li key={stop.id}>
                    <div className="row wrap">
                      <label className="trip-time">
                        Time
                        <input
                          required
                          aria-label={`Time ${i + 1}`}
                          type="time"
                          value={stop.time}
                          onChange={(e) => change("time", e.target.value)}
                        />
                      </label>
                      <label className="trip-wide">
                        Place
                        <input
                          required
                          aria-label={`Place ${i + 1}`}
                          placeholder="Where to?"
                          value={stop.place}
                          maxLength={240}
                          onChange={(e) => change("place", e.target.value)}
                        />
                      </label>
                    </div>
                    <div className="row wrap">
                      <label className="trip-wide">
                        Details
                        <input
                          aria-label={`Details ${i + 1}`}
                          placeholder="Optional"
                          value={stop.details}
                          maxLength={500}
                          onChange={(e) => change("details", e.target.value)}
                        />
                      </label>
                      <label className="trip-short">
                        Cost
                        <input
                          inputMode="decimal"
                          aria-label={`Cost ${i + 1}`}
                          placeholder="0.00"
                          value={stop.cost}
                          onChange={(e) => change("cost", e.target.value)}
                        />
                      </label>
                      {stops.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove stop ${i + 1}`}
                          onClick={() =>
                            update({ stops: stops.filter((s) => s !== stop) })
                          }
                        >
                          <Trash2 />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="row wrap">
              <button
                type="button"
                className="outline"
                disabled={stops.length >= 30}
                onClick={() => update({ stops: [...stops, newStop()] })}
              >
                <Plus />
                Add stop
              </button>
              <span className="trip-hint">
                {stops.length}/30 · Sorted by time when{" "}
                {guest ? "previewed" : "saved"}
              </span>
            </div>
            <FoodPlan
              meals={data.meals}
              change={(meals) => update({ meals })}
            />
            <label>
              Notes
              <textarea
                placeholder="Packing list, reminders…"
                value={notes}
                maxLength={4000}
                onChange={(e) => update({ notes: e.target.value })}
              />
            </label>
          </fieldset>
        ) : (
          <div className="trip-summary">
            <ol>
              {stops.map((s) => (
                <li key={s.id}>
                  <div className="row wrap">
                    <time>{s.time}</time>
                    <strong className="grow">{s.place}</strong>
                    {s.cost && money(cents(s.cost))}
                  </div>
                  {s.details && <p>{s.details}</p>}
                </li>
              ))}
            </ol>
            <FoodPlan meals={data.meals} currency={currency} />
            {notes && <p>{notes}</p>}
          </div>
        )}
        <div className="trip-total row wrap" aria-live="polite">
          <strong className="grow">Total {money(total)}</strong>
          {budget && (
            <>
              Budget {money(cents(budget))}
              <strong>{balance}</strong>
            </>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="row wrap">
          {edit ? (
            <>
              <button disabled={busy} className="primary" type="submit">
                {busy ? "Saving…" : guest ? "Preview itinerary" : "Save trip"}
              </button>
              {initial.title ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditing(false);
                    setDirty(false);
                    setError("");
                  }}
                >
                  Cancel
                </button>
              ) : (
                close && (
                  <button type="button" disabled={busy} onClick={close}>
                    Close
                  </button>
                )
              )}
            </>
          ) : (
            <>
              {!readOnly && (
                <button
                  className="primary"
                  type="button"
                  onClick={() => {
                    setDraft(data);
                    setPersist(() => save);
                    setEditing(true);
                  }}
                >
                  <Pencil />
                  Edit trip
                </button>
              )}
              <button type="button" className="outline" onClick={download}>
                <Download />
                Download itinerary
              </button>
              {close && (
                <button type="button" onClick={close}>
                  Close
                </button>
              )}
            </>
          )}
        </div>
      </form>
    </section>
  );
}
