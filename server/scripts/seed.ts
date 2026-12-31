import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

interface SeedBook {
  name: string;
  number: string;
  type: string;
  publicationDate: string;
  coverImageUrl: string;
}

const baseUrl = String(process.env.SEED_BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
const userCount = Number(process.env.SEED_USERS || 25);
const authorsPerUser = Number(process.env.SEED_AUTHORS_PER_USER || 4);
const booksPerAuthor = Number(process.env.SEED_BOOKS_PER_AUTHOR || 3);
const seedPassword = String(process.env.SEED_PASSWORD || "password123");

function count(name: string, value: number) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a non-negative integer.`);
  }
  return value;
}

const safeUserCount = count("SEED_USERS", userCount);
const safeAuthorsPerUser = count("SEED_AUTHORS_PER_USER", authorsPerUser);
const safeBooksPerAuthor = count("SEED_BOOKS_PER_AUTHOR", booksPerAuthor);

const firstNames = ["Avery", "Jordan", "Morgan", "Riley", "Taylor", "Quinn", "Casey", "Jamie"];
const lastNames = ["Stone", "Rivera", "Chen", "Kim", "Miller", "Patel", "Brooks", "Nguyen"];
const authorNames = [
  "Octavia Blackwood",
  "Elena Starling",
  "Marcus Vale",
  "Nora Finch",
  "Isaac Rowan",
  "Lucia Moreno",
  "Theo Ash",
  "Maya Sterling",
];
const bookNames = ["Silent Horizon", "The Last Lantern", "Neon Dawn", "Paper Kingdom", "Midnight Atlas"];
const bookTypes = ["Novel", "Biography", "Essay", "Science", "Fantasy"];

class RestClient {
  private cookie = "";

  async post(path: string, body: object) {
    const response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(this.cookie ? { cookie: this.cookie } : {}),
      },
      body: JSON.stringify(body),
    });

    const setCookie = response.headers.get("set-cookie");
    if (setCookie) {
      this.cookie = setCookie.split(";", 1)[0];
    }

    let data: any = null;
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    return { response, data };
  }
}

async function ensureUser(client: RestClient, name: string, username: string, email: string) {
  const signup = await client.post("/api/signup", {
    name,
    username,
    email,
    password: seedPassword,
    confirmPassword: seedPassword,
  });

  if (signup.response.status === 201) return "created";
  if (signup.response.status !== 409) {
    throw new Error(`Signup failed for ${email}: ${signup.response.status} ${JSON.stringify(signup.data)}`);
  }

  const login = await client.post("/api/login", { email, password: seedPassword });
  if (!login.response.ok) {
    throw new Error(`Login failed for ${email}: ${login.response.status} ${JSON.stringify(login.data)}`);
  }
  return "existing";
}

async function main() {
  const health = await fetch(`${baseUrl}/api/session`);
  if (!health.ok) {
    throw new Error(`Server is not reachable at ${baseUrl}`);
  }

  console.log(`Seeding via REST API: ${baseUrl}`);
  console.log(`Plan: ${safeUserCount} users, ${safeAuthorsPerUser} authors/user, ${safeBooksPerAuthor} books/author`);

  let usersCreated = 0;
  let authorsCreated = 0;
  let booksCreated = 0;
  let existingUsers = 0;
  let existingAuthors = 0;

  for (let userIndex = 1; userIndex <= safeUserCount; userIndex++) {
    const username = `reader${String(userIndex).padStart(3, "0")}`;
    const email = `${username}@example.com`;
    const name = `${firstNames[(userIndex - 1) % firstNames.length]} ${lastNames[(userIndex - 1) % lastNames.length]}`;
    const client = new RestClient();

    const userResult = await ensureUser(client, name, username, email);
    if (userResult === "created") usersCreated++;
    else existingUsers++;

    for (let authorIndex = 0; authorIndex < safeAuthorsPerUser; authorIndex++) {
      const authorNumber = (userIndex - 1) * safeAuthorsPerUser + authorIndex + 1;
      const authorName = `${authorNames[authorIndex % authorNames.length]} ${String(authorNumber).padStart(3, "0")}`;
      const books: SeedBook[] = [];

      for (let bookIndex = 1; bookIndex <= safeBooksPerAuthor; bookIndex++) {
        const bookNumber = (authorNumber - 1) * safeBooksPerAuthor + bookIndex;
        books.push({
          name: `${bookNames[(bookNumber - 1) % bookNames.length]} ${bookNumber}`,
          number: String(bookIndex),
          type: bookTypes[(bookNumber - 1) % bookTypes.length],
          publicationDate: `${2018 + ((bookNumber - 1) % 8)}-${String(1 + ((bookNumber - 1) % 12)).padStart(2, "0")}-01`,
          coverImageUrl: `https://placehold.co/600x900/111827/55d7ff?text=Book+${bookIndex}`,
        });
      }

      const result = await client.post("/api/authors", { name: authorName, books });
      if (result.response.status === 201) {
        authorsCreated++;
        booksCreated += books.length;
      } else if (result.response.status === 409) {
        existingAuthors++;
      } else {
        throw new Error(`Create author failed for ${authorName}: ${result.response.status} ${JSON.stringify(result.data)}`);
      }
    }
  }

  console.log(
    `Seed complete: ${usersCreated} users, ${existingUsers} existing users, ${authorsCreated} authors, ${existingAuthors} existing authors, ${booksCreated} books created.`,
  );
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});
