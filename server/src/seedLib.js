import { Book } from "./models/Book.js";
import { SEED_BOOKS } from "./data/seedBooks.js";

/**
 * Make sure the five assignment books exist. Safe to call on every cold start,
 * including several serverless instances starting at once: each book is an
 * upsert keyed on title + author, backed by a unique index, so concurrent calls
 * cannot insert duplicates.
 */
export async function ensureSeeded() {
  const existing = await Book.countDocuments();
  if (existing >= SEED_BOOKS.length) {
    return { seeded: false, count: existing };
  }

  try {
    await Book.init();
  } catch (err) {
    // Existing duplicate books block the unique index; `npm run dedupe:books` fixes that.
    console.error("Book index build failed:", err.message);
  }

  let inserted = 0;
  try {
    const result = await Book.bulkWrite(
      SEED_BOOKS.map((book) => ({
        updateOne: {
          filter: { title: book.title, author: book.author },
          update: { $setOnInsert: { ...book, notes: [], videoPosition: 0 } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    inserted = result.upsertedCount;
  } catch (err) {
    // Another instance inserted the same book first (unique index) — fine.
    if (err.code !== 11000 && !err.writeErrors?.every((e) => e.code === 11000)) {
      throw err;
    }
    inserted = err.result?.upsertedCount ?? 0;
  }

  if (inserted > 0) console.log(`Auto-seeded ${inserted} books.`);
  return { seeded: inserted > 0, count: await Book.countDocuments() };
}
