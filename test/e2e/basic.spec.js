import { expect, test } from "@playwright/test";

test("demo questionnaire completes the guided flow", async ({ page }) => {
  await page.goto("/examples/basic.html");

  await expect(page.getByRole("heading", {
    name: "What are we trying to understand first?"
  })).toBeVisible();

  await page.locator('input[name="starting_point"]').fill("What should the site clarify?");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", {
    name: "What is the page supposed to make true?"
  })).toBeVisible();

  await page.locator('select[name="site_goal"]').selectOption("credibility");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", {
    name: "Give me the last pieces."
  })).toBeVisible();

  await page.locator('input[name="business_name"]').fill("Arrow Test Co.");
  await page.locator('input[name="best_contact"]').fill("hello@example.com");
  await page.locator('input[name="deadline"]').fill("Friday");
  await page.getByRole("button", { name: "Next" }).click();

  await expect(page.getByRole("heading", { name: "Complete" })).toBeVisible();
  await expect(page.getByText("Enough. The tool has the structure it needs.")).toBeVisible();
});
