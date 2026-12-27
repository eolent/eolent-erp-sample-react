import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function signInAs(page: Page, name: string): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name, exact: true }).click();
}

async function open(page: Page, menu: string): Promise<void> {
  await page
    .getByRole("navigation", { name: "Main menu" })
    .getByRole("link", { name: menu, exact: true })
    .click();
}

const year = String(new Date().getFullYear());

test("the whole sales flow: companies, a seller with a series, a tax rate, an invoice that is confirmed and printed once", async ({
  page,
  context,
}) => {
  // The names are made in the test, so a retry of a failed attempt starts with names of its own.
  const stamp = `${String(Date.now())}-${String(Math.floor(Math.random() * 1000))}`;
  // The first number of the seller's series is the run's own too: the invoice is found by its number in "Go to", and a second run on the same database (a retry, the plain kit's run) must not find the first one's: six random digits, so runs on one database practically never meet.
  const first = 100_000 + Math.floor(Math.random() * 900_000);
  await signInAs(page, "tenant a");

  // Two companies: the customer and the seller's own company.
  for (const name of [`E2E Customer ${stamp}`, `E2E Seller ${stamp}`]) {
    await open(page, "Companies");
    // An empty list has a second button of the same name in its empty state: the one in the header is the first.
    await page.getByRole("button", { name: "New company" }).first().click();
    const dialog = page.getByRole("dialog", { name: "New company" });
    await dialog.getByLabel("Name").fill(name);
    await dialog.getByRole("button", { name: "Create" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
    // The open company is in the address.
    await expect(page).toHaveURL(/\/companies\/[0-9a-f-]+$/);
  }
  // The page has one h1, and a form with unsaved input asks before the menu leaves the page.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Companies");
  await page.getByLabel("Name", { exact: true }).fill(`E2E Seller ${stamp} changed`);
  await open(page, "People");
  const leave = page.getByRole("dialog", { name: "Leave without saving?" });
  await expect(leave).toBeVisible();
  await leave.getByRole("button", { name: "Stay" }).click();
  await expect(page).toHaveURL(/\/companies\/[0-9a-f-]+$/);
  await page.getByLabel("Name", { exact: true }).fill(`E2E Seller ${stamp}`);
  // The reporting tab of the company just made (no memberships yet): the backend answers an empty tree.
  await page.getByRole("tab", { name: "Reporting" }).click();
  await expect(page.getByText("No memberships here for this view.")).toBeVisible();

  // A person: the open person is in the address too, and a reload shows it again.
  await open(page, "People");
  await page.getByRole("button", { name: "New person" }).first().click();
  const person = page.getByRole("dialog", { name: "New person" });
  await person.getByLabel("First name").fill("Eva");
  await person.getByLabel("Last name").fill(`Tester ${stamp}`);
  await person.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("heading", { name: new RegExp(`Eva Tester ${stamp}`) })).toBeVisible();
  await expect(page).toHaveURL(/\/people\/[0-9a-f-]+$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: new RegExp(`Eva Tester ${stamp}`) })).toBeVisible();

  // The filters of a list are in the address too: they survive a reload and "Clear filters" removes them.
  await open(page, "Companies");
  const search = page.getByLabel("Search by name, number or e-mail");
  await search.fill(`E2E Seller ${stamp}`);
  await expect(page).toHaveURL(/[?&]q=E2E\+Seller/);
  await page.reload();
  await expect(search).toHaveValue(`E2E Seller ${stamp}`);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).not.toHaveURL(/[?&]q=/);
  await expect(search).toHaveValue("");

  // A tax rate.
  await open(page, "Tax rates");
  // An empty list has a second button of the same name in its empty state: the one in the header is the first.
  await page.getByRole("button", { name: "New tax rate" }).first().click();
  const rate = page.getByRole("dialog", { name: "New tax rate" });
  await rate.getByLabel("Name").fill(`E2E 21 ${stamp}`);
  await rate.getByLabel("Rate").fill("21");
  await rate.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("cell", { name: `E2E 21 ${stamp}` })).toBeVisible();

  // A seller with a number series of the format the owner asked for: the example shows the first number before it is saved.
  await open(page, "Sellers");
  await page.getByRole("button", { name: "New seller" }).click();
  const seller = page.getByRole("dialog", { name: "New seller" });
  // The company is one combobox: type a part of the name, choose the match.
  await seller.getByLabel("Company", { exact: true }).fill(`E2E Seller ${stamp}`);
  await seller
    .getByRole("listbox")
    .getByRole("option", { name: `E2E Seller ${stamp}` })
    .click();
  await seller.getByRole("button", { name: "Create" }).click();
  await page.getByRole("tab", { name: "Number series" }).click();
  await page.getByLabel("Number format").fill("{yyyy}{counter:0000}");
  await page.getByLabel("First counter").fill(String(first));
  await expect(page.getByTestId("series-example")).toContainText(`${year}${String(first)}`);
  await page.getByRole("button", { name: "Add a number series" }).last().click();
  // The panel of the seller that was just made: only its own series are in it.
  await expect(
    page.getByRole("tabpanel").getByRole("cell", { name: `${year}${String(first)}`, exact: true }),
  ).toHaveCount(1);

  // The open seller is in the address, and a reload shows it again.
  await expect(page).toHaveURL(/\/sellers\/[0-9a-f-]+$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: `E2E Seller ${stamp}` })).toBeVisible();

  // A draft invoice with a line: the totals are the backend's.
  await open(page, "Invoices");
  // An empty list has a second button of the same name in its empty state: the one in the header is the first.
  await page.getByRole("button", { name: "New invoice" }).first().click();
  const draft = page.getByRole("dialog", { name: "New invoice" });
  await draft.getByLabel("Seller").selectOption({ label: `E2E Seller ${stamp}` });
  await draft.getByLabel("Customer", { exact: true }).fill(`E2E Customer ${stamp}`);
  await draft
    .getByRole("listbox")
    .getByRole("option", { name: `E2E Customer ${stamp}` })
    .click();
  await draft.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("button", { name: "Confirm and take the number" })).toBeDisabled();
  await page.getByLabel("Description").fill("Consulting");
  await page.getByLabel("Quantity").fill("2");
  await page.getByLabel("Unit price").fill("100");
  await page.getByLabel("VAT rate").selectOption({ label: `E2E 21 ${stamp} (21 %)` });
  await page.getByRole("button", { name: "Add a line" }).last().click();
  await expect(page.getByTestId("totals")).toContainText("242");
  // The entry row is ready for the next line: focus is back at its first field.
  await expect(page.getByLabel("Product")).toBeFocused();

  // Change the line in place: the backend's totals follow.
  await page.getByRole("button", { name: "Edit line" }).click();
  const editLine = page.getByRole("row", { name: "Edit line", exact: true });
  await editLine.getByLabel("Quantity").fill("3");
  // Enter in a cell saves the row (the fields belong to the form of the row by its id).
  await editLine.getByLabel("Quantity").press("Enter");
  await expect(editLine).toHaveCount(0);
  await expect(page.getByTestId("totals")).toContainText("363");

  // Remove the line and take it back: the toast offers Undo, which adds the same line again.
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByTestId("totals")).not.toContainText("363");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByTestId("totals")).toContainText("363");
  await expect(page.getByRole("cell", { name: "Consulting" })).toBeVisible();

  // Confirm: the invoice takes its number and is read only.
  await page.getByRole("button", { name: "Confirm and take the number" }).click();
  // It asks first: confirming takes the number for good.
  await page
    .getByRole("dialog", { name: "Confirm this invoice?" })
    .getByRole("button", { name: "Confirm", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: new RegExp(`${year}${String(first)}`) })).toBeVisible();
  await expect(page.getByRole("button", { name: "Print" })).toBeVisible();
  await expect(page.getByLabel("Description")).toHaveCount(0);

  // The confirmed invoice is in the address, so a reload opens it again (the session is kept too).
  await expect(page).toHaveURL(/\/invoices\/[0-9a-f-]+$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: new RegExp(`${year}${String(first)}`) })).toBeVisible();

  // Print: the print link opens the printable page in a new tab, once.
  const popupPromise = context.waitForEvent("page");
  await page.getByRole("button", { name: "Print" }).click();
  const popup = await popupPromise;
  await popup.waitForURL(/\/api\/v1\/print\//);
  await expect(popup.locator("body")).toContainText(`${year}${String(first)}`);
  const again = await page.request.get(popup.url());
  expect(again.status()).toBe(410);

  // "Go to" finds records, not only pages: the customer by name, and the invoice by its number.
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Go to" });
  await palette.getByRole("combobox").fill(`E2E Customer ${stamp}`);
  await palette.getByRole("option", { name: new RegExp(`E2E Customer ${stamp}`) }).click();
  await expect(page).toHaveURL(/\/companies\/[0-9a-f-]+$/);
  await expect(page.getByRole("heading", { name: `E2E Customer ${stamp}` })).toBeVisible();
  await page.keyboard.press("Control+k");
  await palette.getByRole("combobox").fill(`${year}${String(first)}`);
  await palette.getByRole("option", { name: new RegExp(`${year}${String(first)}`) }).click();
  await expect(page).toHaveURL(/\/invoices\/[0-9a-f-]+$/);
  await expect(page.getByRole("heading", { name: new RegExp(`${year}${String(first)}`) })).toBeVisible();

  // "+ Create" from any page: it goes to the list and opens the create dialog, and the request is not left in the address.
  await page.getByRole("button", { name: "+ Create" }).click();
  await page
    .getByRole("dialog", { name: "Create", exact: true })
    .getByRole("option", { name: "New company" })
    .click();
  await expect(page.getByRole("dialog", { name: "New company" })).toBeVisible();
  await expect(page).toHaveURL(/\/companies$/);
});

test("a user who may only read sees no new buttons and no create dialog", async ({ page }) => {
  await signInAs(page, "tenant a limited");
  await open(page, "Companies");
  await expect(page.getByRole("heading", { name: "Companies" })).toBeVisible();
  await expect(page.getByRole("button", { name: "New company" })).toHaveCount(0);
  for (const [menu, button] of [
    ["Sellers", "New seller"],
    ["Tax rates", "New tax rate"],
    ["Products", "New product"],
  ] as const) {
    await open(page, menu);
    await expect(page.getByRole("heading", { name: menu })).toBeVisible();
    // Every page has exactly one h1.
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("button", { name: button })).toHaveCount(0);
  }
});

test("the screens switch to Czech", async ({ page }) => {
  await signInAs(page, "tenant a");
  // The language picker is in the person's menu.
  await page.getByRole("button", { name: /^Account menu/ }).click();
  await page.getByRole("combobox", { name: "Language" }).selectOption("cs");
  await expect(page.getByRole("link", { name: "Firmy", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Faktury", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Faktury" })).toBeVisible();
});

// The purchase-request story of @eolent/approvals: three people, two steps, an e-mail at the end. The mail catcher is the one the backend sends to (SMTP 1025); its HTTP side lists what arrived.
const catcher = process.env.EOLENT_MAIL_CATCHER_URL ?? "http://127.0.0.1:8097";

async function mailTo(address: string, subject: string): Promise<boolean> {
  const response = await fetch(`${catcher}/received`);
  const { items } = (await response.json()) as { items: { to: string[]; raw: string }[] };
  return items.some((item) => item.to.includes(address) && item.raw.includes(`Subject: ${subject}`));
}

async function decide(
  page: Page,
  title: string,
  outcome: "Approve" | "Reject",
  comment: string,
): Promise<void> {
  await open(page, "My approvals");
  const row = page.getByRole("row", { name: new RegExp(title) });
  await row.getByRole("button", { name: "Decide" }).click();
  const dialog = page.getByRole("dialog", { name: "Your decision" });
  await dialog.getByLabel("Comment").fill(comment);
  await dialog.getByRole("button", { name: outcome, exact: true }).click();
  await expect(dialog).toBeHidden();
}

test("a purchase request goes through two approvers and the requester is told by e-mail; a second one is rejected", async ({
  page,
}) => {
  const stamp = `${String(Date.now())}-${String(Math.floor(Math.random() * 1000))}`;
  const big = `Laptops ${stamp}`;
  const small = `Chairs ${stamp}`;

  // Ann asks for 80 000 CZK: above the limit of 50 000, so the head of the department and then finance decide.
  await signInAs(page, "ann");
  for (const [title, amount] of [
    [big, "80000"],
    [small, "10000"],
  ] as const) {
    await open(page, "Purchase requests");
    await page.getByLabel("What").fill(title);
    await page.getByLabel("Amount (CZK)").fill(amount);
    await page.getByRole("button", { name: "Submit for approval" }).click();
    await expect(page.getByRole("link", { name: title })).toBeVisible();
  }
  await page.getByRole("link", { name: big }).click();
  await expect(page.getByText("pending approval")).toBeVisible();
  // Nobody approves their own request: Ann has nothing in My approvals.
  await open(page, "My approvals");
  await expect(page.getByRole("row", { name: new RegExp(big) })).toHaveCount(0);

  // Bob (the head of the department) approves the first and rejects the second; finance is not asked about the 10 000.
  await page.getByRole("button", { name: /^Account menu/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await signInAs(page, "bob");
  await decide(page, big, "Approve", "Needed for the new hires");
  await decide(page, small, "Reject", "Not this quarter");

  // Carol (finance) sees only the 80 000 one, and approves it.
  await page.getByRole("button", { name: /^Account menu/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await signInAs(page, "carol");
  await open(page, "My approvals");
  await expect(page.getByRole("row", { name: new RegExp(small) })).toHaveCount(0);
  await decide(page, big, "Approve", "Within budget");

  // Ann sees both outcomes, and was told by e-mail.
  await page.getByRole("button", { name: /^Account menu/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await signInAs(page, "ann");
  await open(page, "Purchase requests");
  const bigRow = page.getByRole("listitem").filter({ hasText: big });
  const smallRow = page.getByRole("listitem").filter({ hasText: small });
  await expect(bigRow.getByText("approved", { exact: true })).toBeVisible();
  await expect(smallRow.getByText("rejected", { exact: true })).toBeVisible();
  await expect.poll(() => mailTo("ann@alpha.example", `Approved: ${big}, 80000 CZK`)).toBe(true);
  await expect.poll(() => mailTo("ann@alpha.example", `Rejected: ${small}, 10000 CZK`)).toBe(true);
  await expect.poll(() => mailTo("bob@alpha.example", `Approval needed: ${big}, 80000 CZK`)).toBe(true);
});

// The sales story of @eolent/crm, with the data the backend seeds in tenant A: a lead that is still worked, a deal in negotiation, and a won deal whose draft invoice the backend made. The leads, the deals and the pipeline
// board are the screens of the add-on; the invoice is Invoicing's.
test("leads, deals and the pipeline board show the seeded story, and the won deal has a draft invoice", async ({
  page,
}) => {
  await signInAs(page, "tenant a");

  await open(page, "Leads");
  await expect(page.getByRole("heading", { name: "Leads", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ada Lovelace" })).toBeVisible();

  // The board has a column per open stage: Alan's deal is in negotiation, Grace's is won and so not on it.
  await open(page, "Pipeline board");
  await expect(page.getByRole("heading", { name: "Pipeline board", exact: true })).toBeVisible();
  await expect(page.getByText("Enigma Solutions: support contract")).toBeVisible();
  await expect(page.getByText("Compiler Works: annual licence")).toHaveCount(0);

  // The deals list has both; the won deal's page opens with its timeline.
  await open(page, "Deals");
  await expect(page.getByRole("link", { name: "Enigma Solutions: support contract" })).toBeVisible();
  await page.getByRole("link", { name: "Compiler Works: annual licence" }).click();
  await expect(page.getByRole("heading", { name: "Compiler Works: annual licence" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Timeline" })).toBeVisible();

  // The end of the story: a draft invoice for the company of the won deal (made by the backend when the deal was won).
  await open(page, "Invoices");
  await expect(page.getByRole("row").filter({ hasText: "Compiler Works s.r.o." }).first()).toBeVisible();
});
