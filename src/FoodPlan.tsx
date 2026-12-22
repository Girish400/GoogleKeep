import { Plus, Trash2, Utensils } from "lucide-react";
import { newMeal, type Meal } from "./tripModel";
const choices = ["Breakfast", "Lunch", "Dinner", "Snack", "Drinks", "Other"];
export default function FoodPlan({
  meals,
  change,
  currency = "USD",
}: {
  meals: Meal[];
  currency?: string;
  change?: (next: Meal[]) => void;
}) {
  if (!change && !meals.length) return null;
  return (
    <section className="food-plan" aria-label="Food plan">
      <div className="row wrap">
        <h2 className="row grow">
          <Utensils />
          Food plan
        </h2>
        {change && meals.length < 15 && (
          <button
            type="button"
            className="outline"
            onClick={() => change([...meals, newMeal()])}
          >
            <Plus />
            Add meal
          </button>
        )}
      </div>
      {change && (
        <p className="muted">
          Plan what to pack or where to eat. Count each cost once, here or at a
          stop.
        </p>
      )}
      {meals.map((m, i) => {
        const set = (part: Partial<Meal>) =>
          change?.(
            meals.map((row) => (row.id === m.id ? { ...row, ...part } : row)),
          );
        const n = i + 1;
        return change ? (
          <fieldset className="meal" key={m.id}>
            <div className="row wrap">
              <label className="trip-time">
                Time
                <input
                  aria-label={"Meal time " + n}
                  type="time"
                  required
                  value={m.time}
                  onChange={(e) => set({ time: e.target.value })}
                />
              </label>
              <label>
                Meal
                <select
                  aria-label={"Meal " + n}
                  value={m.meal}
                  onChange={(e) => set({ meal: e.target.value })}
                >
                  {choices.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="trip-short">
                Cost
                <input
                  aria-label={"Meal cost " + n}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="99999999.99"
                  step="0.01"
                  placeholder="0.00"
                  value={m.cost}
                  onChange={(e) => set({ cost: e.target.value })}
                />
              </label>
              <button
                type="button"
                aria-label={"Remove meal " + n}
                onClick={() => change(meals.filter((row) => row.id !== m.id))}
              >
                <Trash2 />
              </button>
            </div>
            <div className="row wrap">
              <label className="trip-wide">
                Menu
                <input
                  aria-label={"Menu " + n}
                  required
                  maxLength={500}
                  placeholder="Sandwiches, fruit, water"
                  value={m.menu}
                  onChange={(e) => set({ menu: e.target.value })}
                />
              </label>
              <label>
                Pack or eat at
                <input
                  aria-label={"Meal location " + n}
                  maxLength={240}
                  placeholder="Picnic area or café"
                  value={m.place}
                  onChange={(e) => set({ place: e.target.value })}
                />
              </label>
            </div>
            <label>
              Dietary notes
              <input
                aria-label={"Dietary notes " + n}
                maxLength={300}
                placeholder="Preferences or restrictions"
                value={m.diet}
                onChange={(e) => set({ diet: e.target.value })}
              />
            </label>
          </fieldset>
        ) : (
          <div className="meal" key={m.id}>
            <div className="row wrap">
              <strong className="grow">
                {m.time} · {m.meal}
              </strong>
              {m.cost && (
                <span>
                  {new Intl.NumberFormat(undefined, {
                    style: "currency",
                    currency,
                  }).format(Number(m.cost))}
                </span>
              )}
            </div>
            <p>{m.menu}</p>
            {m.place && <p>{m.place}</p>}
            {m.diet && <p className="muted">Dietary notes · {m.diet}</p>}
          </div>
        );
      })}
    </section>
  );
}
