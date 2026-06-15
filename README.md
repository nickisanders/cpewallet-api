# CPE API

NestJS backend for CPE Wallet. Handles certificate management, CPA license verification, NFT minting, and user authentication via Privy.

## Prerequisites

- Node.js (v18+)
- PostgreSQL (v14+)
- MongoDB

### macOS (Homebrew)

```bash
brew install node postgresql@17 mongodb-community
```

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your credentials. Required variables:

| Variable | Description |
|---|---|
| `POSTGRES_DB_*` | Postgres connection (name, host, port, user, password) |
| `PRIVY_APP_ID`, `PRIVY_APP_SECRET`, `PRIVY_VERIFICATION_KEY` | Privy auth credentials |
| `DIGITAL_OCEAN_*` | DigitalOcean Spaces for file storage |
| `CPA_SOCIETY_API_URL`, `CPA_SOCIETY_API_USER`, `CPA_SOCIETY_API_KEY` | CPA Society API access |
| `WEB3_RPC_URL`, `WEB3_PRIVATE_KEY`, `CONTRACT_ADDRESS` | Blockchain / NFT minting |
| `CORS_ORIGINS` | Allowed origins (e.g. `http://localhost:3000`) |


### 3. Start databases

```bash
brew services start postgresql@17
brew services start mongodb-community
createdb boilerplate   # only needed once
```

### 4. Run the server

```bash
npm run start:dev
```

The API runs at `http://localhost:3100` with hot reload enabled.

If you have seed migrations to apply:

```bash
psql -d boilerplate -f src/infrastructure/database/postgres/migrations/2026-00.sql
```

## Scripts

| Command | Description |
|---|---|
| `npm run start:dev` | Start API in watch mode |
| `npm run start:debug` | Start in debug + watch mode |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run compiled build |
| `npm run test` | Run unit tests |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run test:cov` | Run tests with coverage |
| `npm run lint` | Lint and auto-fix |
| `npm run format` | Format with Prettier |

## Related

- **Frontend**: `cpe-web-app` (sibling directory)
