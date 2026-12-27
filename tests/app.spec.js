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

test('open recipes keep their place, ticks, size and timers when paging between them', async ({ page }) => {
  await page.route(/\.woff2$/, async (route) => { await new Promise((r) => setTimeout(r, 300)); await route.continue(); });
  await open(page, '#/r/roast-leg-of-lamb');
  const tab = (name) => page.locator('#openBar').getByRole('link', { name });
  const y = () => page.evaluate(() => Math.round(scrollY));
  await page.locator('#keepOpen').click();
  await page.locator('#backBtn').click();
  await page.locator('.rcard[href="#/r/mustard-gammon"]').click();
  await page.locator('#keepOpen').click();
  await page.locator('#scaleBar [data-k="2"]').click();
  const doubled = await page.locator('.ticklist li .txt').first().innerText();
  await page.locator('.tchip[data-p]').first().click();
  await page.locator('.ticklist.steps li').nth(1).click();
  await page.evaluate(() => scrollTo(0, 600));
  await expect.poll(y).toBe(600);

  await tab(/Lamb/).click();
  await expect(page.locator('#app h1')).toContainText('Roast Leg of Lamb');
  await expect(tab(/Lamb/)).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#tOpen')).toContainText('Gammon');
  expect(await y()).toBe(0);
  await page.evaluate(() => scrollTo(0, 300));
  await expect.poll(y).toBe(300);

  await tab(/Gammon/).click();
  await expect(page.locator('#app h1')).toContainText('Gammon');
  await expect.poll(y).toBe(600);
  await expect(page.locator('.ticklist.steps li').nth(1).getByRole('checkbox')).toBeChecked();
  await expect(page.locator('.ticklist li .txt').first()).toHaveText(doubled);
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(y).toBe(600); // also after the fonts have arrived
  await expect(page.locator('.ticklist li .txt').first()).toHaveText(doubled);
  await tab(/Lamb/).click();
  await expect.poll(y).toBe(300);
  await page.goBack();
  await expect(page.locator('#q')).toBeVisible(); // switching doesn't pile up behind Back

  await tab(/Lamb/).click();
  await page.locator('#keepOpen').click();
  await expect(tab(/Lamb/)).toHaveCount(0);
  await expect(tab(/Gammon/)).toBeVisible();
  expect(page.problems).toEqual([]);
});

test('swiping pages between open recipes, but not from the edge or while scrolling', async ({ page }) => {
  const kept = ['roast-leg-of-lamb', 'mustard-gammon', 'pork-banger-pasta'].map((id) => ({ id, y: 0, k: 1 }));
  await open(page, '#/r/roast-leg-of-lamb', { openRecipes: kept });
  const swipe = (x1, y1, x2, y2) => page.locator('.section').first().evaluate((el, [x1, y1, x2, y2]) => {
    const fire = (type, x, y) => {
      const touch = { identifier: 1, target: el, clientX: x, clientY: y };
      const e = new Event(type, { bubbles: true });
      Object.assign(e, { touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] });
      el.dispatchEvent(e);
    };
    fire('touchstart', x1, y1); fire('touchend', x2, y2);
  }, [x1, y1, x2, y2]);
  const title = page.locator('#app h1');
  await swipe(10, 300, 200, 300);
  await swipe(200, 300, 100, 500);
  await expect(title).toContainText('Roast Leg of Lamb');
  await swipe(300, 300, 150, 310);
  await expect(title).toContainText('Mustard');
  await swipe(100, 300, 250, 310);
  await expect(title).toContainText('Roast Leg of Lamb');
  await swipe(100, 300, 250, 310);
  await expect(title).toContainText('Pork Banger Pasta');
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

test('the Eet tile shows only the meal name, on one line even on a small iPhone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await open(page, '', { plan: { days: { '2026-12-23': { recipe: 'pork-banger-pasta' } }, sat: {} } });
  const label = page.locator('.plantile .script');
  await expect(label).toHaveText('Tonight: Pork Banger Pasta');
  expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('a recipe that was taken out of the app leaves saved data working', async ({ page }) => {
  const gone = 'christmas-lunch';
  await open(page, '#/plan', { plan: { days: { '2026-12-23': { recipe: gone, extra: ['green-beans'] } }, sat: {} }, openRecipes: [{ id: gone, y: 0, k: 1 }, { id: 'roast-leg-of-lamb', y: 0, k: 1 }], ['ticks:' + gone]: { '0.0': 1 } });
  await expect(page.locator('.savedplan', { hasText: 'Christmas Lunch' })).toContainText('5 dishes');
  await page.goto('index.html#/r/' + gone);
  await expect(page).toHaveURL(/#\/recipes$/);
  await page.goto('index.html');
  await expect(page.locator('.plantile')).toBeVisible();
  expect(page.problems).toEqual([]);
});

test('What can I make? lists recipes by what is ticked and adds the missing things', async ({ page }) => {
  await open(page, '#/recipes');
  await page.getByRole('link', { name: 'What can I make?' }).click();
  await expect(page).toHaveURL(/#\/make$/);
  await expect(page.locator('[data-food="salt"]')).toHaveCount(0); // always there, so not listed
  await page.locator('#makeQ').fill('vineg');
  await expect(page.locator('[data-food="vinegar"]')).toBeVisible();
  await expect(page.locator('[data-food="egg"]')).toBeHidden();
  await page.locator('[data-food="vinegar"]').click();
  await page.locator('#makeQ').fill('');
  for (const id of ['onion', 'sugar']) await page.locator(`[data-food="${id}"]`).click();
  expect(await stored(page, 'makeHave')).toEqual(['vinegar', 'onion', 'sugar']);

  await page.locator('[data-tab="make"]').click();
  const ready = page.locator('.make-sec', { hasText: 'Ready to make' }).locator('+ .rlist');
  await expect(ready.locator('.makecard').first()).toContainText('Onion');
  await expect(ready).toContainText('Olywe');
  const almost = page.locator('.make-sec', { hasText: 'Almost' }).locator('+ .rlist');
  const cider = almost.locator('.makecard', { hasText: 'Apple Cider' });
  await expect(cider).toContainText('Missing: Apples');
  await expect(page.locator('#makeList')).not.toContainText('Frikadelle'); // missing far more than 2

  await cider.getByRole('button', { name: 'Add missing to shopping' }).click();
  await expect(page.locator('#toast')).toHaveText('1 added to grocery list');
  expect((await stored(page, 'grocery')).map((g) => g.text)).toEqual(['6 apples']);
  await cider.getByRole('button', { name: 'Add missing to shopping' }).click();
  await expect(page.locator('#toast')).toHaveText('Already on your list');

  await cider.locator('a').click();
  await expect(page).toHaveURL(/#\/r\/apple-cider-vinegar$/);
  await page.locator('#backBtn').click();
  await expect(page).toHaveURL(/#\/make$/);
  await page.reload();
  await expect(page.locator('[data-tab="make"]')).toHaveAttribute('aria-pressed', 'true'); // ticks are remembered

  await page.locator('[data-tab="have"]').click();
  await page.locator('#makeClear').click();
  expect(await stored(page, 'makeHave')).toEqual([]);
  await page.locator('#toast .undo').click();
  await expect(page.locator('[data-food="onion"]')).toHaveClass(/done/);
});
