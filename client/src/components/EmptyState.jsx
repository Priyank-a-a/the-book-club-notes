import { BookIcon, NoteIcon, SearchIcon, SparkIcon } from "./Icons.jsx";

const ICONS = {
  book: BookIcon,
  note: NoteIcon,
  search: SearchIcon,
  spark: SparkIcon,
};

export default function EmptyState({ icon = "book", tone = "violet", title, message, action, compact = false }) {
  const Icon = ICONS[icon] || BookIcon;
  return (
    <div className={`empty-state tone-${tone}${compact ? " is-compact" : ""}`}>
      <span className="empty-icon">
        <Icon size={compact ? 22 : 28} />
      </span>
      <p className="empty-title">{title}</p>
      {message && <p className="empty-message">{message}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}
