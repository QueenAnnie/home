// The things that must keep working: ticking, undo, saving, pop-ups, timers and opening offline.
const { test, expect } = require('@playwright/test');
const { NOW, open, stored, GROCERY, TODOS } = require('./helpers');

const sheet = (page) => page.locator('dialog[open]');

test('ticking an ingredient by tap and by keyboard is remembered', async ({ page }) => {
  await open(page, '#/r/lemon-poppy-muffins');
  const rows = page.locator('.ticklist').first().getByRole('checkbox');
  await page.locator('.ticklist li .txt').first().click();
  await expect(rows.nth(0)).toBeChecked();
  await rows.nth(1).press('Space');
  await expect(rows.nth(1)).toBeChecked();
  await page.reload();
  await expect(rows.nth(0)).toBeChecked();
  await expect(rows.nth(1)).toBeChecked();
  await rows.nth(0).click();
  await expect(rows.nth(0)).not.toBeChecked();
});

test('scaling a recipe carries over to the grocery list', async ({ page }) => {
  await open(page, '#/r/lemon-poppy-muffins');
  const first = page.locator('.ticklist li .txt').first();
  const before = await first.innerText();
  await page.locator('#scaleBar [data-k="2"]').click();
  await expect(first).not.toHaveText(before);
  const doubled = await first.innerText();
  await page.locator('#addList').click();
  await sheet(page).getByRole('checkbox').nth(1).click();
  await expect(sheet(page).getByRole('checkbox').nth(1)).not.toBeChecked();
  const n = await sheet(page).getByRole('checkbox').count();
  await page.locator('#sAdd').click();
  await expect(sheet(page)).toHaveCount(0);
  const list = await stored(page, 'grocery');
  expect(list.length).toBe(n - 1);
  expect(list[0].text).toBe(doubled);
});

test('grocery items can be added, ticked, removed and brought back', async ({ page }) => {
  await open(page, '#/list', { grocery: GROCERY });
  await page.getByLabel('Add an item').fill('Tea');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Milk' }).click();
  await expect(page.getByRole('checkbox', { name: 'Milk' })).toBeChecked();
  await page.getByRole('button', { name: 'Remove Milk' }).click();
  await expect(page.getByRole('checkbox', { name: 'Milk' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('checkbox', { name: 'Milk' })).toBeChecked();
  expect((await stored(page, 'grocery')).map((g) => g.text).sort()).toEqual(['2 eggs', 'Flour', 'Milk', 'Tea']);
});

test('to-do items can be ticked, and unticked again', async ({ page }) => {
  await open(page, '#/todo/todo', { todos: TODOS, todoShowDone: true });
  await page.getByRole('checkbox', { name: 'Paint the gate' }).click();
  await expect(page.getByRole('checkbox', { name: 'Paint the gate' })).toBeChecked();
  await page.clock.runFor(1500);
  await page.getByRole('checkbox', { name: 'Water plants' }).click();
  await page.clock.runFor(1500);
  const items = (await stored(page, 'todos')).lists[0].items;
  expect(items.map((i) => [i.id, i.done]).sort()).toEqual([['q', true], ['w', false]]);
});

test('a pop-up closes by tapping beside it, with Escape, and when going back', async ({ page }) => {
  await open(page, '#/recipes');
  await page.locator('.rcard').first().click();
  const add = page.locator('#addList');
  await add.click();
  await expect(sheet(page)).toBeVisible();
  await page.mouse.click(200, 20);
  await expect(sheet(page)).toHaveCount(0);
  await add.click();
  await page.keyboard.press('Escape');
  await expect(sheet(page)).toHaveCount(0);
  await expect(add).toBeFocused();
  await add.click();
  await page.goBack();
  await expect(page).toHaveURL(/#\/recipes$/);
  await expect(page.locator('dialog')).toHaveCount(0);
});

test('Undo can be tapped while the timers pop-up is open, and after it closes', async ({ page }) => {
  await open(page, '#/recipes');
  await page.locator('#tOpen').click();
  const rows = sheet(page).locator('#tsPre .pstart');
  const before = await rows.allInnerTexts();
  await sheet(page).locator('#tsPre [data-act=del]').first().click();
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await rows.allInnerTexts()).toEqual(before);
  await sheet(page).locator('#tsPre [data-act=del]').first().click();
  await page.locator('#tsClose').click();
  await expect(sheet(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  expect((await stored(page, 'timerPresets')).length).toBe(before.length);
});

test('a finished timer rings on top of an open pop-up until it is stopped', async ({ page }) => {
  await open(page, '#/r/lemon-poppy-muffins', { timers: [{ id: 't', name: 'Rice', secs: 60, end: Date.parse(NOW) + 5000, left: null }] });
  await page.locator('#addList').click();
  await page.clock.runFor(7000);
  await expect(page.getByRole('alertdialog')).toContainText('Rice');
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.locator('#sAdd')).toBeVisible();
});

test('planning a meal saves it and offers the ingredients', async ({ page }) => {
  await open(page, '#/plan');
  await page.locator('.meal').first().click();
  await page.getByLabel('Search or type a meal').fill('lemon poppy');
  await page.locator('[data-r="lemon-poppy-muffins"]').click();
  await expect.poll(async () => Object.values((await stored(page, 'plan')).days)).toContainEqual(expect.objectContaining({ recipe: 'lemon-poppy-muffins' }));
  expect(page.problems).toEqual([]);
});

test('a warning stays on screen when saving fails', async ({ page }) => {
  await open(page, '#/list');
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await page.getByLabel('Add an item').fill('Tea');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('.savewarn')).toBeVisible();
});

test('the whole app opens without internet', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'the test tool can only switch off the internet properly in Chrome');
  await page.goto('index.html');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.tiles')).toBeVisible();
  await page.goto('index.html#/recipes');
  await expect(page.locator('.rcard').first()).toBeVisible();
});

test('every file the app loads is in the saved copy', async ({ request }) => {
  const sw = await (await request.get('sw.js')).text();
  const files = JSON.parse(sw.match(/var FILES = (\[[\s\S]*?\]);/)[1]);
  for (const f of files) expect((await request.get(f)).status(), f).toBe(200);
  const html = await (await request.get('index.html')).text(), css = await (await request.get('fonts.css')).text();
  const used = [...html.matchAll(/(?:src|href)="([^":#]+)"/g), ...css.matchAll(/url\(['"]?([^'")]+)/g)].map((m) => m[1].replace(/^\.\//, ''));
  expect(used.filter((f) => f && !files.includes(f))).toEqual([]);
});
