# eolent-erp-sample-react

A sales-invoicing and purchase-request application on [Eolent](https://github.com/eolent/eolent): the shell of the frontend kit, the platform modules (identity, tenants, audit) and the add-ons [Parties](https://github.com/eolent/eolent-parties-react), [Invoicing](https://github.com/eolent/eolent-invoicing-react), [Approvals](https://github.com/eolent/eolent-approvals-react) and [CRM](https://github.com/eolent/eolent-crm-react), all from their **published npm packages**, exactly as a customer's application would use them. Its backend is [eolent-erp-sample-dotnet](https://github.com/eolent/eolent-erp-sample-dotnet).

It proves that the add-ons work together outside the kernel repository, and its end-to-end tests and screenshots (light and dark, wide and phone) are the browser proof of the Parties and Invoicing screens.

**This is a sample, not for production.** The backend signs in with test tokens.

## Purchase requests with approvals

The **Purchase requests** page (`src/purchases.tsx`) is the application's own part: a form that submits a request to the backend (`POST /api/purchasing/requests`), the list, and a page per request with the `ApprovalPanel` of `@eolent/approvals` (state, steps, decisions, Withdraw for the requester). **My approvals**, the decision dialog, **Delegations** and **Approval flows** come from `approvalsModule()`. Sign in as `ann` (asks), `bob` (head of the department), `carol` (finance) or `erin` (director). The end-to-end test `a purchase request goes through two approvers…` runs the story in a browser, including the e-mails, which it reads from the mail catcher the backend sends to (`EOLENT_MAIL_CATCHER_URL`, default `http://127.0.0.1:8097`; the backend's README says how to start it).

## Leads and deals that end in an invoice

`crmModule()` of [`@eolent/crm`](https://github.com/eolent/eolent-crm-react) is registered like the other add-ons (`src/App.tsx`: the module, its messages and `CrmClientProvider` with a `createCrmClient` of its own, as for Approvals). It brings **Leads**, **Deals**, the **Pipeline board**, **My tasks**, **Reports** and the CRM settings (pipelines, lists, e-mail templates, mailboxes, rules, consent); the record page of a lead or a deal has its **timeline**. The backend seeds a small story in tenant Alpha (sign in as `tenant a`): a lead that is still worked, a deal in negotiation, and a won deal. **When a deal is won, the backend makes a draft invoice for its company** (the CRM keeps no invoices; the backend's handler, `Sales.cs`, says how), which is then in **Invoices**. The end-to-end test `leads, deals and the pipeline board show the seeded story…` walks it in a browser.

Known gaps, both of the add-on's current screens and not of this sample: the deal page does not list the deal's related documents, so the link from the deal to its invoice is not shown there (the invoice is in Invoices, for the deal's company); and the Parties pages do not carry the CRM timeline or profile (the add-on offers `CrmTimeline` and `CrmProfileSection` as parts, and Parties has no seam for them yet). There are no screenshots of the CRM pages: their lists show the time a record was made, which is the server's and not a fixed date as in the other seeds. Every other screenshot was rendered again, because the menu has the CRM entries.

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
