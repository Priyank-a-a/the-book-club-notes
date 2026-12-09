import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchBooks, friendlyError } from "../api.js";
import EmptyState from "../components/EmptyState.jsx";
import { ArrowRightIcon, NoteIcon } from "../components/Icons.jsx";
import { ErrorBanner, LoadingStatus } from "../components/StatusMessage.jsx";
import { spineClass } from "../lib/spine.js";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "fiction", label: "Fiction" },
  { value: "nonfiction", label: "Nonfiction" },
];

function normalizeFilter(raw) {
  const value = String(raw || "all").toLowerCase();
  if (value === "fiction" || value === "nonfiction") return value;
  return "all";
}

function uniqueById(books) {
  return [...new Map((books || []).map((b) => [b.id, b])).values()];
}

function notesLabel(count) {
  if (count === 0) return "No notes yet";
  return `${count} club note${count === 1 ? "" : "s"}`;
}

function SkeletonGrid() {
  return (
    <ul className="book-grid" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="book-card is-skeleton">
          <div className="cover skeleton-block" />
          <div className="book-card-body">
            <span className="skeleton-line w-70" />
            <span className="skeleton-line w-40" />
            <span className="skeleton-line w-90" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function BookListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = normalizeFilter(searchParams.get("genre"));
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchBooks(filter);
        if (!cancelled) setBooks(uniqueById(data.books));
      } catch (err) {
        if (!cancelled) {
          setBooks([]);
          setError(friendlyError(err, "Could not load books."));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [filter, reloadKey]);

  function setFilter(next) {
    if (next === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ genre: next });
    }
  }

  return (
    <main className="page">
      <header className="page-hero">
        <span className="eyebrow">Your book club</span>
        <h1 className="page-title">Club shelf</h1>
        <p className="lede">
          Pick a book, watch its intro, and pin your thoughts to the moments
          that matter.
        </p>
      </header>

      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Filter by genre">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={filter === item.value ? "segment is-active" : "segment"}
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
              disabled={loading}
            >
              {item.label}
            </button>
          ))}
        </div>
        {!loading && !error && (
          <span className="count-chip">
            {books.length} on shelf
          </span>
        )}
      </div>

      {loading && (
        <>
          <LoadingStatus label="Loading books…" />
          <SkeletonGrid />
        </>
      )}

      {!loading && error && (
        <ErrorBanner
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      )}

      {!loading && !error && (
        <section aria-live="polite" aria-label="Books">
          {books.length === 0 ? (
            <EmptyState
              icon="search"
              tone="pink"
              title="No books match this filter."
              message="Try another genre, or browse the whole shelf."
              action={
                filter !== "all" && (
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => setFilter("all")}
                  >
                    Show all books
                  </button>
                )
              }
            />
          ) : (
            <ul className="book-grid">
              {books.map((book) => {
                const notesCount = book.notesCount || 0;
                return (
                  <li key={book.id}>
                    <Link to={`/books/${book.id}`} className="book-card">
                      <div
                        className={`cover ${spineClass(book.title)}`}
                        aria-hidden="true"
                      >
                        <span className="cover-genre">{book.genre}</span>
                        <span
                          className={notesCount ? "note-badge" : "note-badge is-empty"}
                        >
                          <NoteIcon size={13} />
                          {notesCount}
                        </span>
                        <span className="cover-letter">
                          {book.title?.trim()?.[0] || "?"}
                        </span>
                      </div>
                      <div className="book-card-body">
                        <span className="book-card-title">{book.title}</span>
                        <span className="book-card-author">by {book.author}</span>
                        {book.description && (
                          <span className="book-card-blurb">{book.description}</span>
                        )}
                        <span className="book-card-foot">
                          <span className="book-card-notes">{notesLabel(notesCount)}</span>
                          <span className="card-cta" aria-hidden="true">
                            <ArrowRightIcon size={16} />
                          </span>
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
