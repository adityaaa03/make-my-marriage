# Make My Marriage

Make room for the moments that matter.

This Next.js App Router project currently serves a responsive placeholder at
`/`. The homepage lives in `src/app/(marketing)/page.tsx`. No credentials,
environment files or external services are needed to run it locally.

## Local development

Use Node.js 24.x and pnpm 10.34.10. If you use nvm, run `nvm install` and
`nvm use` from the repository root to select the version in `.nvmrc`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Stop the server with Ctrl+C.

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
