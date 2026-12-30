import "reflect-metadata";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import Authors, { Book } from "./models/authors";
import Users from "./models/users";
import { initializeDatabase } from "./orm/data-source";

if (process.env.NODE_ENV !== "production") {
  dotenv.config();
}

const authorNames = [
  "Ada Lovelace", "Octavia Butler", "Gabriel Garcia Marquez", "Ursula K. Le Guin",
  "James Baldwin", "Toni Morrison", "Haruki Murakami", "Mary Shelley",
  "N. K. Jemisin", "Neil Gaiman", "Margaret Atwood", "Kazuo Ishiguro",
];

const bookNames = [
  "The Hidden Archive", "Midnight Compass", "A Map of Dreams", "The Glass Library",
  "River of Stars", "The Quiet City", "Beyond the Horizon", "Letters from Tomorrow",
  "The Last Garden", "Signal in the Snow", "The Paper Kingdom", "Echoes of Summer",
];

const bookTypes = ["Fiction", "Fantasy", "Science Fiction", "Mystery", "Biography", "History"];

function randomInt(max: number) {
  return Math.floor(Math.random() * max);
}

function randomBooks(): Book[] {
  const count = 1 + randomInt(5);
  const shuffled = [...bookNames].sort(() => Math.random() - 0.5);

  return shuffled.slice(0, count).map((name, index) => ({
    name,
    number: String(index + 1),
    type: bookTypes[randomInt(bookTypes.length)],
    publicationDate: `${1950 + randomInt(76)}-${String(1 + randomInt(12)).padStart(2, "0")}-${String(1 + randomInt(28)).padStart(2, "0")}`,
    coverImageUrl: "",
  }));
}

async function seed() {
  await initializeDatabase();

  let demoUser = await Users.findOne({ email: "demo@nodeauth.local" });
  if (!demoUser) {
    demoUser = await Users.create({
      name: "Demo User",
      username: "demo",
      email: "demo@nodeauth.local",
      passwordHash: await bcrypt.hash("Demo1234", 12),
      timezone: "UTC",
      blocked: false,
    });
  }

  const desiredCount = Number(process.env.SEED_AUTHOR_COUNT || 12);
  const existing = await Authors.find({ ownerId: demoUser.id });
  const existingNames = new Set(existing.map((author) => author.name));
  let added = 0;

  for (const name of [...authorNames].sort(() => Math.random() - 0.5).slice(0, desiredCount)) {
    if (existingNames.has(name)) continue;

    await new Authors({
      name,
      ownerId: demoUser.id,
      books: randomBooks(),
    }).save();
    added += 1;
  }

  console.log(`Seed complete: ${added} random author(s) added for demo@nodeauth.local`);
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
