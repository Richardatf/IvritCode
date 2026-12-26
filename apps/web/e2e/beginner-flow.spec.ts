import { expect, test } from "@playwright/test";

test("builds pointed Hebrew, deletes a grapheme, and animates the constellation", async ({
  page,
}) => {
  await page.goto("/#observatory");
  const editor = page.getByRole("textbox", { name: "First IvritCode program" });
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "Add Hiriq" }).click();
  await expect(page.getByRole("alert")).toContainText("Choose a Hebrew letter");
  await page.getByRole("button", { name: /^Aleph \(/ }).click();
  await page.getByRole("button", { name: "Add Hiriq" }).click();
  await expect(editor).toHaveValue("אִ");
  await page.getByRole("button", { name: "Delete grapheme" }).click();
  await expect(editor).toHaveValue("");
  for (const name of ["Aleph", "Vav", "Resh"])
    await page.getByRole("button", { name: new RegExp(`^${name} \\(`) }).click();
  await page.getByRole("button", { name: "Run the letters" }).click();
  await expect(page.getByRole("heading", { name: "The constellation has formed." })).toBeVisible();
  await expect(page.getByLabel("Circular 22-letter constellation")).toBeVisible();
  await page.getByRole("button", { name: "Read the Constellation" }).click();
  await expect(
    page.getByRole("heading", {
      name: /The (Full Spectrum|Chorus|Mirror|Return|Spiral|Flame|Still Point|Open Field)/,
    }),
  ).toBeVisible();
  await expect(page.getByText("Reflective reading / deterministic evidence")).toBeVisible();
  await expect(page.getByRole("button", { name: "Close the Reading" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(page.getByRole("link", { name: "Inspect Run Passport" })).toHaveAttribute(
    "href",
    /https:\/\/quantumetzchaim\.com\/\?passport=/,
  );
  await page.getByRole("button", { name: "Watch the Journey" }).click();
  await expect(page.getByText(/Step \d+ of 3/)).toBeVisible();
});

test("restores Hebrew source from the Quantum Etz Chaim return link", async ({ page }) => {
  await page.goto(`/?source=${encodeURIComponent("אור")}#observatory`);
  await expect(page.getByRole("textbox", { name: "First IvritCode program" })).toHaveValue("אור");
});

test("executes the integer arithmetic example in the QEC playground", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Enter the IvritCode Observatory" }).click();
  await page
    .getByText("Advanced: experimental ivritcode-0.1 compiler and QEC details", { exact: true })
    .click();
  await expect(page.getByLabel("Pointed Hebrew source")).toHaveValue(
    "יִ $r1, 5\nכִ $r1, 2\nלִ $r1, 3",
  );
  await page.getByRole("button", { name: "Compile and run safe example" }).click();
  await expect(page.locator(".qec-output")).toContainText("r1 = 9");
  await expect(page.locator(".qec-output")).toContainText("3 metered steps");
  await page.getByLabel("Pointed Hebrew source").fill("לִ $r1, 1.5");
  await page.getByRole("button", { name: "Compile and run safe example" }).click();
  await expect(page.locator(".qec-lab").getByRole("alert")).toContainText("VerificationDenied");
});

test("binds a Passport to a completed run and invalidates it on source edits", async ({ page }) => {
  await page.goto("/#observatory");
  const editor = page.getByRole("textbox", { name: "First IvritCode program" });
  const passport = page.getByRole("link", { name: "Inspect Run Passport" });
  const run = page.getByRole("button", { name: "Run the letters" });
  await editor.fill("אור");
  await run.click();
  const original = await passport.getAttribute("href");
  expect(original).toContain("?passport=");
  await page.getByRole("button", { name: "Watch the Journey" }).click();
  await expect(page.getByText(/Step [1-3] of 3/)).toBeVisible();
  await expect(passport).toHaveAttribute("href", original!);
  await editor.fill("שלום");
  await expect(passport).toHaveCount(0);
  await expect(editor).toHaveValue("שלום");
  await run.click();
  const next = await passport.getAttribute("href");
  expect(next).not.toBe(original);
  const parsed = JSON.parse(new URL(next!).searchParams.get("passport")!);
  expect(parsed.source).toBe("שלום");
  await page.locator(".operator-menu button").first().click();
  await expect(passport).toHaveCount(0);
  await editor.fill("");
  await run.click();
  await expect(passport).toHaveCount(0);
  await expect(page.getByRole("alert")).toContainText("Enter at least one");
});
