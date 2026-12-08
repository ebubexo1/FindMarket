import { readdir, unlink } from "node:fs/promises";
import path from "node:path";
import { config } from "./config";
import { connectDb, disconnectDb } from "./db";
import {
  ContactIntent,
  Listing,
  Market,
  MediaNode,
  Merchant,
  Review,
  Route,
  Section,
  Session,
  Shop,
} from "./models";

/**
 * Empties every domain collection. Useful when resetting a development database.
 * It does not insert anything: real data is created through merchant onboarding.
 */
async function main(): Promise<void> {
  await connectDb();

  const names = [
    "ContactIntent",
    "Session",
    "Merchant",
    "Route",
    "MediaNode",
    "Review",
    "Listing",
    "Shop",
    "Section",
    "Market",
  ];

  const results = await Promise.all([
    ContactIntent.deleteMany({}),
    Session.deleteMany({}),
    Merchant.deleteMany({}),
    Route.deleteMany({}),
    MediaNode.deleteMany({}),
    Review.deleteMany({}),
    Listing.deleteMany({}),
    Shop.deleteMany({}),
    Section.deleteMany({}),
    Market.deleteMany({}),
  ]);

  const deleted = Object.fromEntries(
    names.map((name, index) => [name, results[index]?.deletedCount ?? 0]),
  );

  let uploadsRemoved = 0;
  try {
    const files = await readdir(config.uploadDir);
    await Promise.all(
      files
        .filter((file) => file !== ".gitkeep")
        .map(async (file) => {
          await unlink(path.join(config.uploadDir, file));
          uploadsRemoved += 1;
        }),
    );
  } catch {
    // No uploads directory yet; nothing to remove.
  }

  console.log(
    JSON.stringify(
      { level: "info", msg: "database cleared", deleted, uploadsRemoved },
      null,
      2,
    ),
  );
  await disconnectDb();
}

main().catch(async (error: unknown) => {
  console.error(
    JSON.stringify({
      level: "error",
      msg: "clear: failed",
      error: error instanceof Error ? error.message : String(error),
    }),
  );
  await disconnectDb().catch(() => undefined);
  process.exit(1);
});
