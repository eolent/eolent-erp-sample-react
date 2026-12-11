# AGENTS.md

Guidance for AI coding agents (and humans) working in this repository.

## What this repository is

A sample application on the published `@eolent/*` npm packages: the sales-invoicing app (`src`, Vite and React) with the Parties and Invoicing add-ons. It is the frontend of `eolent-erp-sample-dotnet`. It is an application, not a package: nothing here is published, and it must use only what a customer's application could use (the published packages, no workspace links to the kit or to the add-ons).

## Layout

```
src/                 the application (App.tsx, main.tsx, erp-client.ts: the typed client of the backend)
src/generated/       types generated from openapi/erp.v1.json (do not edit; pnpm api:generate)
openapi/erp.v1.json  copy of the backend's golden description (CI diffs it against eolent-erp-sample-dotnet)
e2e/erp.spec.ts      the browser tests; e2e/screenshots/ the screenshot tests and their images
```

## Rules

1. Versions are exact and set in `package.json` (the kit at one version, each add-on at its own release); raise them by hand, together with the backend's.
2. After the backend's description changes: `pnpm api:refresh ../eolent-erp-sample-dotnet/openapi/erp.v1.json`, `pnpm api:generate`.
3. The screenshots are rendered in the Playwright container (`pnpm e2e:screenshots:update`); review the images before committing them.
4. Sign off every commit (`git commit -s`). Never commit secrets or personal data; sample data uses invented names and `example.com`, `*.example` and `*.test`.

## Checks before proposing a change

```bash
pnpm check && pnpm e2e && pnpm e2e:screenshots   # the last two need the backend running
```
