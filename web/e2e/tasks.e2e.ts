import { expect, test, type Locator, type Page } from '@playwright/test';

const uniqueTitle = (prefix: string) => `${prefix} ${Date.now()}`;

/** Fills the form and submits. `due` is a datetime-local value; omit it to keep the default. */
async function addTask(page: Page, title: string, due?: string) {
  await page.getByLabel('Activitate nouă').fill(title);
  if (due !== undefined) await page.getByLabel('Termen').fill(due);
  await page.getByRole('button', { name: 'Adaugă' }).click();
}

const itemOf = (page: Page, title: string): Locator =>
  page.getByRole('listitem').filter({ hasText: title });

const confirmDialog = (page: Page) => page.getByRole('alertdialog');

test.beforeEach(async ({ page }) => {
  await page.goto('/tasks');
});

test('AD-01: adds a task and clears the form', async ({ page }) => {
  const title = uniqueTitle('AD-01');
  await addTask(page, title);
  await expect(itemOf(page, title)).toBeVisible();
  await expect(itemOf(page, title)).toContainText('Urmează');
  await expect(page.getByLabel('Activitate nouă')).toHaveValue('');
});

test('AD-02: rejects an empty title', async ({ page }) => {
  await addTask(page, '   ');
  await expect(page.getByText('Titlul este obligatoriu.')).toBeVisible();
});

test('AD-03: the title field stops at 200 characters', async ({ page }) => {
  const field = page.getByLabel('Activitate nouă');
  await expect(field).toHaveAttribute('maxlength', '200');
  await field.fill('a'.repeat(250));
  await expect(field).toHaveValue('a'.repeat(200));
});

test('AD-04: rejects a missing deadline', async ({ page }) => {
  await addTask(page, uniqueTitle('AD-04'), '');
  await expect(page.getByText('Alege un termen valid.')).toBeVisible();
});

test('AD-06: a past deadline is accepted and shown as Restant', async ({ page }) => {
  const title = uniqueTitle('AD-06');
  await addTask(page, title, '2020-01-01T10:00');
  await expect(itemOf(page, title)).toContainText('Restant');
});

test('ST-14: Complet, then Reactivează', async ({ page }) => {
  const title = uniqueTitle('ST-14');
  await addTask(page, title);
  const item = itemOf(page, title);
  await item.getByRole('button', { name: 'Complet', exact: true }).click();
  await expect(item).toContainText('Complet');
  await item.getByRole('button', { name: 'Reactivează' }).click();
  await expect(item).toContainText('Urmează');
});

test('ST-15: Anulează marks the task Anulat', async ({ page }) => {
  const title = uniqueTitle('ST-15');
  await addTask(page, title);
  const item = itemOf(page, title);
  await item.getByRole('button', { name: 'Anulează' }).click();
  await expect(item).toContainText('Anulat');
});

test('ST-13: becomes Restant without a reload when the deadline passes', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-05T10:00:00') });
  await page.goto('/tasks');
  const title = uniqueTitle('ST-13');
  await addTask(page, title, '2026-11-05T10:01');
  await expect(itemOf(page, title)).toContainText('Urmează');
  await page.clock.fastForward('02:00');
  await expect(itemOf(page, title)).toContainText('Restant');
});

test('DEL-03: Anulează in the dialog keeps the task', async ({ page }) => {
  const title = uniqueTitle('DEL-03');
  await addTask(page, title);
  await itemOf(page, title).getByRole('button', { name: 'Șterge' }).click();
  await expect(confirmDialog(page)).toContainText(title);
  await confirmDialog(page).getByRole('button', { name: 'Anulează' }).click();
  await expect(confirmDialog(page)).toHaveCount(0);
  await expect(itemOf(page, title)).toBeVisible();
});

test('DEL-04: Esc closes the dialog and keeps the task', async ({ page }) => {
  const title = uniqueTitle('DEL-04');
  await addTask(page, title);
  await itemOf(page, title).getByRole('button', { name: 'Șterge' }).click();
  await page.keyboard.press('Escape');
  await expect(confirmDialog(page)).toHaveCount(0);
  await expect(itemOf(page, title)).toBeVisible();
});

test('DEL-02: Șterge in the dialog removes the task', async ({ page }) => {
  const title = uniqueTitle('DEL-02');
  await addTask(page, title);
  await itemOf(page, title).getByRole('button', { name: 'Șterge' }).click();
  await confirmDialog(page).getByRole('button', { name: 'Șterge' }).click();
  await expect(itemOf(page, title)).toHaveCount(0);
});
