# eolent-erp-sample-react

A sales-invoicing and purchase-request application on [Eolent](https://github.com/eolent/eolent): the shell of the frontend kit, the platform modules (identity, tenants, audit) and the add-ons [Parties](https://github.com/eolent/eolent-parties-react), [Invoicing](https://github.com/eolent/eolent-invoicing-react) and [Approvals](https://github.com/eolent/eolent-approvals-react), all from their **published npm packages**, exactly as a customer's application would use them. Its backend is [eolent-erp-sample-dotnet](https://github.com/eolent/eolent-erp-sample-dotnet).

It proves that the add-ons work together outside the kernel repository, and its end-to-end tests and screenshots (light and dark, wide and phone) are the browser proof of the Parties and Invoicing screens.

**This is a sample, not for production.** The backend signs in with test tokens.

## Purchase requests with approvals

The **Purchase requests** page (`src/purchases.tsx`) is the application's own part: a form that submits a request to the backend (`POST /api/purchasing/requests`), the list, and a page per request with the `ApprovalPanel` of `@eolent/approvals` (state, steps, decisions, Withdraw for the requester). **My approvals**, the decision dialog, **Delegations** and **Approval flows** come from `approvalsModule()`. Sign in as `ann` (asks), `bob` (head of the department), `carol` (finance) or `erin` (director). The end-to-end test `a purchase request goes through two approvers…` runs the story in a browser, including the e-mails, which it reads from the mail catcher the backend sends to (`EOLENT_MAIL_CATCHER_URL`, default `http://127.0.0.1:8097`; the backend's README says how to start it).

## Run it

Start the backend (see its README), then:

```bash
pnpm install
EOLENT_ERP_TOKENS_FILE=/path/to/tokens.env pnpm dev   # http://localhost:5174
```

`EOLENT_ERP_API_URL` is where the backend listens (default `http://localhost:18081`); the dev server proxies `/api` to it and offers the test tokens on the sign-in page.

```bash
pnpm check                  # types, lint, format, generated types, unit tests
pnpm e2e                    # the sales flow and the rest, in a browser, against the running backend
pnpm e2e:screenshots        # compares every page with the images in e2e/screenshots/__screenshots__ (needs Docker)
```

`openapi/erp.v1.json` is a copy of the backend's golden description; the client types in `src/generated` are generated from it (`pnpm api:refresh <path or URL>`, then `pnpm api:generate`). CI diffs the copy against the backend's file.

The history of the sample from before it moved here (it began as `apps/erp-sample` of eolent-react) is kept.

## Licence

Apache-2.0. See [LICENSE](LICENSE).
