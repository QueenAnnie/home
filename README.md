# Home

Ané's home app: recipes (Kook), grocery list (Lys), fasting (Vas), to-do lists (Doen), meal plan (Eet) and best fishing times and lowest tides for mussels (Vis).
Open the GitHub Pages link on your phone and use "Add to Home Screen".

- Recipes live in `recipes.js`.
- After changing any file, always bump `VERSION` in `sw.js`. Phones open the saved copy first, so without a bump they keep the old version. List new files under `FILES` there too.
- Saved data uses `remmers:` localStorage keys (kept from the original name so data isn't lost).
- Tests live in `tests/` and run by themselves on every pull request. To run them yourself: `cd tests && npm ci && npx playwright install && npm test`.
