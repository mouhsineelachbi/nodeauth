# NodeAuth

NodeAuth is a full-stack authentication and author-management application built with Angular, NestJS, and TypeORM.

It includes session-based login and signup, profile management, protected author and book records, an administrator dashboard, account blocking, and support for MongoDB, PostgreSQL, SQL Server, and Oracle databases.

## Features

- Session-based authentication with bcrypt password hashing
- User signup, login, logout, profile updates, and account deletion
- Per-user author and book management
- Book types managed by administrators
- Administrator tools for managing users, authors, books, and book types
- MongoDB-backed sessions in production
- Docker and Docker Compose support
- Angular and NestJS automated test suites
- GitHub Actions CI for the client and server

## Technology Stack

| Area | Technology |
| --- | --- |
| Frontend | Angular 21, TypeScript, RxJS |
| Backend | Node.js, NestJS, TypeScript |
| Authentication | express-session, bcryptjs |
| Database | TypeORM with MongoDB, PostgreSQL, SQL Server, or Oracle |
| Styling | CSS |
| Testing | Vitest, Playwright, Node test runner |
| Deployment | Docker, Nginx |

## Project Structure

```text
.
├── client/                 # Angular frontend
│   ├── src/app/            # Components, pages, routes, and application configuration
│   ├── public/             # Public static assets
│   └── Dockerfile          # Angular production image served by Nginx
├── server/                 # NestJS/TypeORM backend
│   ├── Dockerfile          # Combined server and Angular production image
│   └── src/
│       ├── models/         # User, author, and book-type models
│       ├── database/       # TypeORM data source configuration
│       ├── controllers/    # App, author, book, book-type, and admin controllers
│       ├── app.module.ts
│       └── main.ts         # Nest application entry point
├── docker-compose.yml      # Application and MongoDB services
├── docker-compose.databases.yml
└── .github/workflows/      # Client and server CI workflows
```

## Requirements

- Node.js 24
- npm
- Docker and Docker Compose (for containerized setup)
- One supported database

## Quick Start with Docker

The default Compose setup runs MongoDB, the NestJS server, and the Angular client.

```bash
docker compose up --build
```

Open:

- Frontend: `http://localhost:4200`
- Backend/API: `http://localhost:3000`

Stop the services:

```bash
docker compose down
```

To also remove the MongoDB volume:

```bash
docker compose down -v
```

## Local Development

### 1. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

Set at least `DB_TYPE`, `DATABASE_URL`, `PORT`, and `SESSION_SECRET`. A local MongoDB configuration is provided by default:

```dotenv
DB_TYPE=mongodb
DATABASE_URL=mongodb://127.0.0.1:27017/nodeauth
PORT=3000
SESSION_SECRET=replace-with-a-random-secret
ADMIN_EMAIL=your-admin@example.com
COOKIE_SECURE=false
```

### 2. Start a database

Start MongoDB with Docker:

```bash
docker compose up mongodb
```

For PostgreSQL, SQL Server, or Oracle, use the database-specific profile in `docker-compose.databases.yml`:

```bash
docker compose -f docker-compose.databases.yml --profile postgres up
docker compose -f docker-compose.databases.yml --profile mssql up
docker compose -f docker-compose.databases.yml --profile oracle up
```

Example database URLs:

```dotenv
# PostgreSQL
DB_TYPE=postgres
DATABASE_URL=postgresql://nodeauth:nodeauth@127.0.0.1:5432/nodeauth

# SQL Server
DB_TYPE=mssql
DATABASE_URL=mssql://sa:NodeAuth123!@127.0.0.1:1433/nodeauth

# Oracle
DB_TYPE=oracle
DATABASE_URL=oracle://nodeauth:nodeauth@127.0.0.1:1521/FREEPDB1
```

Database container credentials are defined in `docker-compose.databases.yml`. Oracle may require additional time to initialize before it is ready.

### 3. Install dependencies

```bash
npm ci --prefix server
npm ci --prefix client
```

### 4. Start the backend

```bash
npm run start:dev --prefix server
```

The API and the built Angular application are available at `http://localhost:3000` when the client build exists.

### 5. Start the Angular development server

In another terminal:

```bash
npm start --prefix client
```

Open `http://localhost:4200`.

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DB_TYPE` | Yes | `mongodb` | Database type: `mongodb`, `postgres`, `mssql`, or `oracle` |
| `DATABASE_URL` | Yes | None | TypeORM database connection URL |
| `PORT` | No | `3000` | NestJS server port |
| `SESSION_SECRET` | Production | development secret | Secret used to sign session cookies |
| `ADMIN_EMAIL` | No | None | Email address granted administrator access |
| `COOKIE_SECURE` | No | `false` | Set to `true` when serving cookies over HTTPS |
| `NODE_ENV` | No | development | Set to `production` for production behavior |
| `SEED_BASE_URL` | No | `http://127.0.0.1:3000` | Running server base URL used by the REST seed script |
| `SEED_USERS` | No | `25` | Number of demo users to create |
| `SEED_AUTHORS_PER_USER` | No | `4` | Number of demo authors to create for each user |
| `SEED_BOOKS_PER_AUTHOR` | No | `3` | Number of demo books to create for each author |
| `SEED_PASSWORD` | No | `password123` | Password used for generated demo accounts |

## Seed Demo Data

The seed script creates demo users, authors, books, and book types.

```bash
npm run seed --prefix server
```

Custom volume:

```bash
SEED_USERS=50 SEED_AUTHORS_PER_USER=6 SEED_BOOKS_PER_AUTHOR=5 npm run seed --prefix server
```

Generated demo accounts use usernames such as `reader001` and passwords set to `password123`.

The script does not remove existing records.

## Testing

Build and test the server:

```bash
npm run build --prefix server
npm test --prefix server
```

Build and test the Angular client:

```bash
npm run build --prefix client
npm run test --prefix client -- --watch=false
```

Run Playwright end-to-end tests:

```bash
npm run test:e2e --prefix client
```

## Production Build

Build and run the combined application image:

```bash
docker build -f server/Dockerfile -t nodeauth .
docker run --env-file .env -p 3000:3000 nodeauth
```

The combined image builds the Angular application, installs the server dependencies, compiles the TypeScript server, and serves the Angular SPA through NestJS.

For a frontend-only container setup, the client image uses Nginx and proxies API and admin routes to the `app` service:

```bash
docker compose up --build
```

## CI

GitHub Actions runs automatically for pull requests and pushes to `develop` or `master`:

- `.github/workflows/server.yml` installs dependencies, builds the server, and runs server tests.
- `.github/workflows/client.yml` installs dependencies, builds Angular, and runs client tests.
