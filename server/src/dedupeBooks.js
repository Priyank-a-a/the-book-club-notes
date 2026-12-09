/**
 * One-off cleanup for duplicate books (same title + author), e.g. created by
 * concurrent serverless cold starts before seeding was made race-safe.
 *
 * Keeps the oldest copy of each book, moves notes from the other copies onto it,
 * keeps the furthest playback position, then deletes the extra copies.
 *
 *   npm run dedupe:books --prefix server            # dry run, prints the plan
 *   npm run dedupe:books --prefix server -- --apply # performs the cleanup
 *
 * Point MONGODB_URI at Atlas (e.g. in .env) to clean production.
 */
import mongoose from "mongoose";
import { connectDb } from "./db.js";
import { Book } from "./models/Book.js";

const apply = process.argv.includes("--apply");

async function run() {
  await connectDb();

  const groups = await Book.aggregate([
    { $sort: { createdAt: 1, _id: 1 } },
    {
      $group: {
        _id: { title: "$title", author: "$author" },
        ids: { $push: "$_id" },
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gt: 1 } } },
  ]);

  if (groups.length === 0) {
    console.log("No duplicate books found.");
  }

  for (const group of groups) {
    const [keepId, ...dropIds] = group.ids;
    const copies = await Book.find({ _id: { $in: dropIds } }).lean();
    const movedNotes = copies.flatMap((c) => c.notes || []);
    const maxPosition = Math.max(0, ...copies.map((c) => c.videoPosition || 0));

    console.log(
      `${group._id.title} — keep ${keepId}, remove ${dropIds.length} copy(ies), move ${movedNotes.length} note(s)`,
    );
    if (!apply) continue;

    const keep = await Book.findById(keepId);
    keep.notes.push(...movedNotes);
    keep.videoPosition = Math.max(keep.videoPosition || 0, maxPosition);
    await keep.save();
    await Book.deleteMany({ _id: { $in: dropIds } });
  }

  if (apply) {
    await Book.syncIndexes();
    console.log(`Done. ${await Book.countDocuments()} book(s) remain; unique index ensured.`);
  } else if (groups.length) {
    console.log("\nDry run only. Re-run with --apply to clean up.");
  }

  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error("Dedupe failed:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});
