export const CATEGORIES = [
  { id: "general", label: "General", emoji: "💬" },
  { id: "positive", label: "Positive", emoji: "👍" },
  { id: "negative", label: "Negative", emoji: "👎" },
  { id: "suggestion", label: "Suggestion", emoji: "💡" },
];

export function categoryMeta(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
}

export default function CategoryPicker({ value, onChange }) {
  return (
    <div className="category-picker" role="radiogroup" aria-label="Feedback category">
      {CATEGORIES.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={value === c.id}
          className={`chip ${value === c.id ? "chip-active" : ""}`}
          onClick={() => onChange(c.id)}
        >
          <span aria-hidden="true">{c.emoji}</span> {c.label}
        </button>
      ))}
    </div>
  );
}
