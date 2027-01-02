# Make My Marriage

Make room for the moments that matter.

The responsive marketing homepage at `/` lives in `src/app/(marketing)/page.tsx`.
It runs locally without credentials or environment files. See
[Project status](docs/PROJECT_STATUS.md) for completed milestones and open items.

## Local development

Use Node.js 24.x and pnpm 10.34.10. If you use nvm, run `nvm install` and
`nvm use` from the repository root to select the version in `.nvmrc`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Stop the server with Ctrl+C.

## Server configuration

The homepage works without an environment file. To specify the application
origin, copy `.env.example` to `.env.local` and set `APP_ORIGIN` to the
HTTP or HTTPS origin of the app. Omit credentials, paths, queries and fragments.
Restart the server after changing it. Validation runs when the Node.js server
initializes. With an invalid origin, Next.js can keep listening while returning
HTTP 500. Check the server log for the setting name, correct it and restart.
Import `env` from `@/config/env` in server code.

## Shared HTTP helpers

For future JSON Route Handlers, call `handleApiRequest` from
`@/lib/http/handle-api-request` with static module and operation names and a
callback. The callback receives a generated request ID. Return `{ data }`,
`{ status: 201, data }`, `{ status: 202, data }` or `{ status: 204 }`.
The helper sets private cache headers and includes the ID in `X-Request-Id`,
the JSON envelope and one structured log entry. A 204 has no body.

Use `readJson` or `parseInput` from `@/lib/http/input` with strict Zod object
schemas. Throw `ApiError` from `@/lib/http/api-error` for expected failures.
Validation responses use fixed messages and known codes. Only schema-declared
fields and array indexes appear in paths. Dynamic keys and paths without a
schema fall back to `input`. Revisions must be nonnegative safe integers.
Unexpected exceptions produce a generic 500 response.
Never pass request data or raw URLs as log labels.
These helpers do not authenticate or authorize requests.

## Verification

Run these commands from the repository root with the development server stopped.

```sh
pnpm check
pnpm build
pnpm start
```

`pnpm check` runs `pnpm format:check`, `pnpm lint` and `pnpm typecheck`.
The type check generates Next.js route types before running TypeScript.
`pnpm start` serves the production build locally.

Use `pnpm format` to format source files and `pnpm lint:fix` to apply ESLint
fixes in `src/`. Both commands can modify files. The specifications under
`docs/` are excluded from formatting.
