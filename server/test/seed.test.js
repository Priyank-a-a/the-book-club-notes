import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { Book } from "../src/models/Book.js";
import { SEED_BOOKS } from "../src/data/seedBooks.js";
import { ensureSeeded } from "../src/seedLib.js";
import { startTestServer } from "./helpers.js";

let api;

before(async () => {
  api = await startTestServer("book-club-notes-test-seed");
});

beforeEach(async () => {
  await Book.deleteMany({});
});

after(async () => {
  await api.stop();
});

describe("ensureSeeded", () => {
  it("seeds each book once even when several cold starts race", async () => {
    await Promise.all(Array.from({ length: 6 }, () => ensureSeeded()));
    assert.equal(await Book.countDocuments(), SEED_BOOKS.length);
    const { data } = await api.request("GET", "/api/books");
    const titles = data.books.map((b) => b.title);
    assert.equal(new Set(titles).size, titles.length);
  });

  it("leaves an already-seeded shelf (and its notes) untouched", async () => {
    await ensureSeeded();
    const book = await Book.findOne({ title: SEED_BOOKS[0].title });
    book.notes.push({ text: "Keep me", pinTime: 3 });
    await book.save();

    const result = await ensureSeeded();
    assert.equal(result.seeded, false);
    const again = await Book.findById(book._id);
    assert.equal(again.notes.length, 1);
  });

  it("rejects inserting a second copy of the same title and author", async () => {
    await ensureSeeded();
    await Book.init();
    await assert.rejects(
      Book.create({ ...SEED_BOOKS[0] }),
      (err) => err.code === 11000,
    );
  });
});
