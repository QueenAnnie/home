# Home app: User Requirements Specification (URS)

| | |
|---|---|
| Document | URS-HOME-001 |
| Version | 1.17 (describes the app as built on `main`, 27 December 2026) |
| Owner | Ané |
| Sources | Code on `main` (`app.js`, `vis.js`, `recipes.js`, `sw.js`) and PRs #1 to #35 |

## 1. Purpose

Home is a personal phone app for running the household kitchen and day-to-day lists, plus a helper for fishing times and mussel tides. This URS states what the app must do, so that new features and changes can be checked against it.

## 2. Scope

In scope: recipes (Kook), grocery list (Lys), fasting tracker (Vas), to-do lists (Doen), weekly meal plan (Eet), best fishing times and lowest tides for mussels (Vis), kitchen timers, settings with backup and restore.

Out of scope: user accounts, syncing between phones, a server or database, notifications while the app is closed, nutrition or calorie tracking, charts (apart from the mussel tide curve).

## 3. Users and use environment

| ID | Requirement |
|---|---|
| UR-01 | The app is used by one person on their own iPhone, held in one hand while cooking or shopping. |
| UR-02 | The app shall be installable on the phone's home screen ("Add to Home Screen") and open full screen, named **Home**, with its own icon (a steaming pot under a roof line, in the app's teal). |
| UR-03 | The app shall work without an internet connection after it has been opened once online. |
| UR-04 | The app shall need no sign-in. |

## 4. General requirements

| ID | Requirement | Source |
|---|---|---|
| GR-01 | The home screen shall show tiles for Kook (Recipes), Lys (Grocery List), Vas (Fasting), Doen (To Do), Eet (meal plan) and Vis (Best Fishing Times). Tiles shall show live status where relevant (fast elapsed time, items left to do, today's meal). | #2, #3, #4, #13 |
| GR-02 | A top bar shall show a Back button, a Settings (gear) button and a grocery cart button with a count of unticked items. | #1 |
| GR-03 | All data shall be saved on the phone automatically, with no Save button. If a change can't be saved (for example, storage is full), a warning shall stay on screen until saving works again. The app shall first drop the saved Vis forecasts to make room. | all, #18, #22 |
| GR-04 | Saved data shall survive app updates and renames. Storage keys keep the `remmers:` prefix for this reason. | #5 |
| GR-05 | Destructive actions (delete a list, delete a fast, remove or clear grocery items, cancel a fast, move items, delete a timer preset) shall offer **Undo**. Undo shall also work after moving to another page, without leaving that page. | #2, #3, #4, #6, #18 |
| GR-06 | Short confirmations shall appear as a toast message (for example "3 added to grocery list"). A toast shall only catch taps while it shows an Undo button. | all, #18 |
| GR-07 | A **Keep screen on** button shall be available on recipes, the grocery list and each to-do list. The choice is shared across these pages. The screen shall also stay on while a kitchen timer runs. Other pages let the screen sleep. | #7, #9 |
| GR-08 | After any file change, the offline cache version (`VERSION` in `sw.js`) shall be bumped, otherwise phones keep the old files. New files shall be added to the `FILES` list there. A changed icon or image shall get a new file name, because phones keep showing a cached picture with the same name. | README, #17, #35 |
| GR-09 | Recipes, the grocery list and to-do lists shall each have a **Hide ticked / Show ticked (n)** button that hides or shows ticked items without removing them. Each of the three remembers its own choice. To-do lists start hidden; recipes and the grocery list start shown. Fully ticked grocery groups are hidden too, and a fully ticked recipe section shows "All ticked ✓". | #19 |
| GR-10 | List buttons shall sit in the same place on every list: above the items, with the add box (where there is one) above them. On a recipe they sit under the title. They come in the same order: send or add, hide/show ticked, clear, then **Keep screen on**. Recipes end with **Keep recipe open**. | #20 |
| GR-11 | Pop-ups shall use the browser's own dialog. They shall close with their button, by tapping beside them, or when going back, and the page behind shall not scroll or be tappable. Undo messages shall stay tappable above an open pop-up. | v1.13 |

## 5. Functional requirements

### 5.1 Recipes (Kook)

| ID | Requirement | Source |
|---|---|---|
| RC-01 | The app shall hold a built-in recipe collection, kept in `recipes.js`. Each recipe has a title, optional subtitle, category and cooking method. | initial |
| RC-02 | Categories shall be Meals, Stuff, Nommies and Salads. A recipe may have no cooking method (for example a salad). Methods shall be Stove Top, Oven, Air Fryer and Fermentation, each with an icon. | initial |
| RC-03 | The recipe list shall be searchable by recipe name or ingredient, ignoring case and accents, and filterable by one category and any number of methods. Search and filters shall be remembered. | initial |
| RC-04 | A recipe page shall show its sections: ingredients, numbered steps and notes. Ingredients and steps can be ticked off by tapping; ticks are remembered per recipe and can be cleared with **Clear ticked** (with Undo), which never removes the ingredients or steps. | initial, #20 |
| RC-05 | **Add to grocery list** shall open a sheet listing all ingredients ticked, so the user can untick what they already have before adding. Items already on the list for that recipe shall not be added twice. | initial |
| RC-06 | Each recipe shall have a **My Notes** box that saves as the user types. Recipes with a note shall show a pencil mark in the list. | #1 |
| RC-07 | Recipes with ingredients shall have a **Make ½× 1× 2× 3×** switch that scales ingredient amounts (whole numbers, decimals, fractions, ranges and amounts in brackets). Pack sizes after "x" stay the same, ml and g are rounded to kitchen-friendly numbers, and changed numbers are shown in bold. Steps and notes are not scaled. The switch starts at 1× each time a recipe opens, unless the recipe is kept open (RC-09). | #12, v1.14 |
| RC-08 | **Add to grocery list** shall add the scaled amounts. | #12 |
| RC-09 | **Keep recipe open** shall give a recipe a tab in a bar at the bottom of the home screen, the recipe list and recipe pages. One tap on a tab, or a swipe left or right on an open recipe, shall switch recipes. Each open recipe shall keep its ticks, its place on the page and its size (RC-07), also after the app closes. Tapping the button again removes the tab. Timers keep running when switching, and Back goes to the recipe list. | v1.14 |
| RC-10 | The recipe list shall have a **What can I make?** button. It opens a page that lists every ingredient used in the recipes, once each, grouped as Meat & fish, Veg & fruit, Dairy & eggs, Baking, Tins, jars & dry goods, Spices & herbs and Other, with a search box. English and Afrikaans names count as one ingredient (eggs and eiers). Salt, pepper, oil and water are always there and are not listed. The user ticks what they have. | v1.17 |
| RC-11 | **What I can make** shall list recipes from all categories: **Ready to make** (nothing missing) first, then **Almost** (1 or 2 things missing, named on the card). Recipes missing more are left out. A line with choices ("sour cream or milk") is met by any of them, and optional lines never count as missing. Tapping a recipe opens it, and Back returns to this page. | v1.17 |
| RC-12 | **Add missing to shopping** shall put the missing ingredient lines on the grocery list under that recipe, without adding them twice. Ticks shall be remembered until **Clear** (with Undo), and the page opens on the results while anything is ticked. | v1.17 |

### 5.2 Grocery list (Lys)

| ID | Requirement | Source |
|---|---|---|
| GL-01 | The user shall be able to add free-text items, tick items off, remove single items, clear ticked items and clear all, with Undo for each removal. Undo shall keep anything added since. | initial, #18 |
| GL-02 | Items shall be grouped by the recipe or source they came from ("Other" for typed items, "From <list name>" for items from a to-do list). A recipe planned more than once in the week shows "×N". | #4, #6 |
| GL-03 | A **Combine A–Z** view shall list all items alphabetically, ignoring leading amounts and units, as an alternative to **By meal**. The choice is remembered. | #4 |
| GL-04 | A × on a recipe group shall remove all of that group's items, with Undo. | #4 |
| GL-05 | Unticked items shall be shareable via **WhatsApp**, the phone's **Share** sheet (where supported) and **Copy**, as text grouped by recipe. | initial |
| GL-06 | Each grocery item shall offer **Copy to list** (stays, marked 📋) or **Move to list** (removed) to a to-do list, including a new list. | #6 |

### 5.3 Fasting (Vas)

| ID | Requirement | Source |
|---|---|---|
| FT-01 | The user shall pick a plan (13:11, 16:8, 18:6, 20:4, 24h) and start a fast. | #2 |
| FT-02 | A running fast shall show a ring with elapsed time, time to go and the goal end time. It keeps counting with the app closed. | #2 |
| FT-03 | While fasting the user shall be able to change the plan (goal becomes start + new length), edit the start time (length kept, goal moves with it; start can't be in the future), edit the goal time, end the fast or cancel it without saving (with Undo). | #2, #8 |
| FT-04 | Finished fasts shall be listed in a history with day streak, average of the last 7 and number of goals reached. Entries can be edited or deleted (with Undo). | #2 |
| FT-05 | The Vas tile shall show a small progress ring and elapsed time while a fast is running. | #2 |

### 5.4 To-do lists (Doen)

| ID | Requirement | Source |
|---|---|---|
| TD-01 | The user shall be able to create, rename and delete lists (delete with Undo). The app starts with one list called "To Do". | #3 |
| TD-02 | Items shall be free text with a tick box. Pasting several lines shall add each line as its own item. | #3 |
| TD-03 | Done items shall be listed below the open items when shown (see GR-09). **Clear ticked** removes them, with Undo, whether they are shown or hidden. | #3, #19, #20 |
| TD-04 | Open items shall be shareable via WhatsApp and Copy. | #3 |
| TD-05 | Each item shall offer **Copy to shopping** (stays, marked 🛒) or **Move to shopping** (removed), with Undo. Copying twice shall not duplicate it on the grocery list. | #6 |
| TD-06 | The Doen tile shall show how many items are left to do. | #3 |

### 5.5 Meal plan (Eet)

| ID | Requirement | Source |
|---|---|---|
| MP-01 | The plan shall show one week, Monday to Sunday, one meal per day. Each day has a menu to pick breakfast, lunch or supper. It starts as supper, and as lunch on Sundays. | #4, v1.10 |
| MP-02 | Tapping a day shall let the user search and pick a recipe (meals first) or type free text (for example "Braai"), or clear the day. | #4 |
| MP-03 | The user shall be able to browse back up to 4 weeks and plan ahead without limit. Older weeks shall be removed automatically. | #4 |
| MP-04 | **Add this week to grocery list** shall add the ingredients of every planned recipe, skipping free-text meals, leftovers and items already on the list. A double batch adds doubled amounts. | #4, v1.12 |
| MP-05 | When a planned meal whose items are on the grocery list is changed or cleared, the app shall ask "Update grocery list?". Yes removes the old meal's unticked items (unless the recipe is still planned on another day) and adds the new meal's. Ticked items stay. **Not now** changes nothing. | #4 |
| MP-06 | The Eet tile shall show today's meal ("Tonight: …", "Lunch: …" or "Breakfast: …"), using only the recipe's title and not its subtitle, so it fits on one line. | #4, v1.10, v1.16 |
| MP-07 | On the day the running fast reaches its goal, Eet shall show that time, linked to Vas. If a recipe is planned and the goal falls around that meal (05:00 to 10:00 for breakfast, 10:00 to 15:00 for lunch, from 16:00 for supper), it shall also show when to start cooking: the recipe's cooking time earlier, or 30 minutes if it has none. | v1.9 |
| MP-08 | Mussel ideas shall be part of Holiday mode (MP-15), switched on or off with **I’m at the coast, suggest mussels**. They stop when the holiday ends. A last day at the coast set in an earlier version becomes the holiday. | v1.9, v1.12 |
| MP-09 | While on, each week shall show at most one mussel idea: the lowest daylight tide that is not marked unsafe (VS-13), has a full swell and wind forecast, ends its picking time by 08:00 for breakfast, 12:00 for lunch or 18:00 for supper, and falls on a day with no meal. A week that already has the mussel recipe gets no idea. **No thanks** hides that day's idea, with Undo. | v1.9 |
| MP-10 | Tides shall be for the spot picked in Vis, or otherwise the spot nearest to the phone. The page shall name the spot. If the phone is more than 80 km from the coast, no ideas shall show. | v1.9 |
| MP-11 | **Plan it** shall show the picking time, the red tide and permit warning, and the ingredients to untick. The mussels themselves start unticked. It then plans the recipe and adds the ticked items to the grocery list, with Undo. Unticked items shall also be left out by **Add this week to grocery list**. | v1.9 |
| MP-12 | A planned mussel day shall keep showing its picking time, and shall warn if the forecast turns unsafe. | v1.9 |
| MP-13 | A planned meal shall be movable to another day of the week by dragging the handle on its card, with the page scrolling near the edges. Tapping the handle shall list the days of this week and the next to pick from, and the up and down arrow keys shall move it one day. | v1.10 |
| MP-14 | Moving a meal onto a day that has one shall swap the two. A meal time picked for a meal moves with it. Every move shall offer Undo. Moving does not change the grocery list. | v1.10 |
| MP-15 | A switch at the top of Eet shall change between **Work week** and **Holiday**. Starting a holiday asks for its last day, after which Eet goes back to Work week by itself. Tapping **Work week** ends the holiday early, with Undo. | v1.12 |
| MP-16 | Recipes may have a rough cooking time, shown in the meal picker and on planned days. Work nights are Monday to Thursday outside a holiday. When picking a meal for a work night, suppers of 40 minutes or less shall be listed first; on other days the slow suppers come first. | v1.12 |
| MP-17 | A supper marked as good for doubling shall offer **Cook double?** on Saturdays and Sundays before a work night. The user picks an open day in the next 3 days for the leftovers. If the meal is on the grocery list, its amounts are doubled. It can be set back to a single batch, and both have Undo. | v1.12 |
| MP-18 | A leftovers day shall show which day it was cooked, add nothing to the grocery list, and warn if there is no double batch in the 3 days before it. | v1.12 |
| MP-19 | **Plan next week for me** (or this week, when it has open work nights) shall suggest a double batch for Sunday, its leftovers for a work night, and quick suppers for the other work nights, starting with those not planned for the longest time. Days with a meal and holidays are left alone. **Swap** gives another idea or leaves the day open. Using it plans the meals and adds everything for those days, and for meals already planned up to Saturday, to the grocery list, with Undo. | v1.12 |
| MP-20 | From 16:00 on the evening before a planned meal that needs thawing or making ahead, the home screen shall show a reminder with **Done** (with Undo). It shall not show for holiday days. It only shows while the app is open. | v1.12 |
| MP-21 | A planned recipe shall take more dishes with **+ Add a dish**. Each extra dish shows under the meal with a × to take it off (with Undo). Picking a new main dish keeps the others. Every dish counts for **Add this week to grocery list** and **Plan next week for me**. | v1.15 |
| MP-22 | A meal with two or more dishes shall show **Plan the cook**. It asks when the meal is served (starting at 08:00, 13:00 or 18:30 for breakfast, lunch or supper), shows when to start and the hands-on time, then opens the Cook Plan. | v1.15 |
| MP-23 | The Cook Plan shall work back from the serve time using each recipe's cooking times (`cook` in `recipes.js`). It shall list **Get ahead** first: prep that can be done any time before cooking starts, even the night before. Then **On the day**: every timed step of every dish in one list, ending with Serve. Every meal recipe shall have cooking times and get-ahead steps. | v1.15, v1.16 |
| MP-24 | The Cook Plan shall show the hands-on and waiting time, a "Nothing to do until …" line for quiet spells of 20 minutes or more, and a ▶ timer button on steps that need one (KT-04 names it "<Recipe> · 20m"). Steps can be ticked off and are remembered per day. Today, the next step is outlined. Timers shall never start by themselves: only tapping ▶ starts one. | v1.15, v1.16 |
| MP-25 | When two dishes need the oven at different heats at once, the dish that comes out first shall be made ready earlier, as far as it can wait (for example resting meat), and the Cook Plan says so. If that isn't enough, it shall warn about the clash. A recipe without cooking times starts at its rough cooking time, and the Cook Plan says that it can't check it. | v1.15 |
| MP-26 | **Save this plan** shall keep the dishes, meal time and serve time under a name, under **Saved plans** at the bottom of Eet, not with the recipes. **Put on a day** shall plan a saved plan on any of the next 14 days (with Undo); × deletes it (with Undo). Christmas Lunch comes as a starter. Saved plans are part of the backup. A saved plan, planned day, open recipe or tick that points to a recipe since taken out of the app shall keep working without errors. | v1.15, v1.16 |

### 5.6 Kitchen timers

| ID | Requirement | Source |
|---|---|---|
| KT-01 | Recipe pages shall show up to 3 favourite timer buttons (default 5m, 30m, 1h) and a ⏱ button in the top bar. | #9 |
| KT-02 | Several timers can run at once. While any runs, on every page the top bar shall show the soonest timer's name and countdown, a "+N" badge for the others, and a thin progress line (teal, tan in the last minute, grey when paused). | #9 |
| KT-03 | The ⏱ sheet shall list running timers (rename, pause/resume, cancel), presets (tap to start, ★ to pin to the top bar up to 3, ✕ to delete, with Undo) and a custom timer (optional name, h/min/sec) that can be started once or saved as a preset. | #9, #18 |
| KT-04 | Timer names: a favourite started on a recipe is called "<Recipe> · 5m"; presets keep their name; custom timers use the name typed, or the same rule. | #9 |
| KT-05 | When a timer ends the app shall show a full-screen flashing alert with a loud two-tone sound and vibration. It keeps ringing until **Stop** is tapped and offers **+1 min** snooze. It shows how long ago each timer finished. The sound shall play even with the iPhone's silent switch on, where the phone allows it. | #9, 2d4e200 |
| KT-06 | Timers shall keep correct time if the app is closed and reopened. | #9 |
| KT-07 | A Settings option (**Offer an iPhone timer when I start one**) shall, when a timer starts, offer a **Set** button. This starts the same timer in the iPhone Clock app through a "Home Timer" Shortcut, so it rings even when the phone is locked. Settings shall explain the one-time Shortcut setup and offer a 10-second test. | 2d4e200 |

### 5.7 Fishing times and mussel tides (Vis)

| ID | Requirement | Source |
|---|---|---|
| VS-01 | The Vis page shall find the nearest point on the South African coast from the phone's location. If location is refused, unavailable or more than 600 km from the coast, it shall ask the user to search for a spot instead. | #13 |
| VS-02 | The user shall be able to search a built-in list of coastal beaches and towns by name. A picked spot is remembered until **📍 Me** is tapped. | #13 |
| VS-03 | The last 3 spots picked shall show as quick buttons, newest first, after **📍 Me**. All four buttons share one row without scrolling. | #14 |
| VS-04 | For fishing, the app shall get a 4-day forecast from Open-Meteo (free, no account): tide, swell, sea temperature, wind, gusts, pressure, rain and sunrise/sunset. | #13 |
| VS-05 | Every hour shall be scored on tide movement, dawn and dusk, wind, swell, pressure trend, rain and moon phase. The page shall show the best 4 two-hour windows with the reasons, an hour-by-hour strip and upcoming high and low tides. | #13 |
| VS-06 | Unsafe fishing hours (wind of 35 km/h or more, gusts of 55 km/h or more, or swell of 3.5 m or more) shall never be suggested. On the hour-by-hour strip they shall all be one even red, whatever their score. A key under the strip shall explain the colours ("Darker = better fishing", "Unsafe: strong wind or big swell"), and the note at the bottom shall give the limits. | #13, #21 |
| VS-07 | A forecast shall be reused for 3 hours for the same spot, separately for Fish and Mussels. If it can't be fetched, the page shall say so and offer **Try again**. | #13, #22 |
| VS-08 | The Vis code (`vis.js`) shall only run when the Vis page is opened, or when Eet needs tides for mussel ideas, so it doesn't slow down the rest of the app. It is saved for offline use with the other files, so the page opens without internet. | #13, #17 |
| VS-09 | A switch at the top of Vis shall change between **🎣 Fish** and **🦪 Mussels**. The choice is remembered, and both sides use the same spot search, quick buttons and location. | #22 |
| VS-10 | The Mussels page shall show the 4 lowest daylight low tides of the next 14 days, lowest first, each with date, time, height, a tide curve and the picking time (1½ hours either side of low, cut off at sunrise and sunset). Sliding a finger along the curve shall show the height at any time. It shall also list all daylight low tides in date order. | #22 |
| VS-11 | Heights shall be in metres from the average sea level at the spot over the past 3 months, and the page shall say that printed tide tables use a different starting point. | #22 |
| VS-12 | Where the sea forecast ends (about 9 days), later tides shall be worked out from the past 3 months of sea levels and marked as such. Swell shall show as not known yet. | #22 |
| VS-13 | Mussel times with swell of 2.5 m or more, wind of 35 km/h or more, or gusts of 55 km/h or more shall be marked unsafe in red, but still listed. | #22 |
| VS-14 | The Mussels page shall remind the user to check for red tide warnings, and shall never suggest that the app can tell whether shellfish are safe to eat. | #22 |
| VS-15 | The Mussels page shall show an hour-by-hour strip for the next 14 days, like the fishing one: the lower the tide, the darker the hour. Unsafe daylight hours shall be one even red (limits as in VS-13) and night hours a thin line. A key shall explain the colours, and the strip shall say from which day there is no swell forecast. | #25 |

### 5.8 Settings, backup and restore

| ID | Requirement | Source |
|---|---|---|
| BK-01 | **Make a backup** shall save a `home-backup-YYYY-MM-DD.json` file containing notes, grocery list, fasting, to-do lists, meal plan, timer presets and Vis fishing spots. The app shall then ask whether the file saved, and only count the backup if the answer is Yes. | #1 to #5, #15, #18 |
| BK-02 | **Restore** shall load a backup file and merge it: notes for the same recipe are replaced; grocery items, fasts, lists, items, plan days and timer presets are added if missing (a phone with only the starter presets takes the backup's presets as they are); Vis spots are restored if the phone has none; nothing is deleted. Restoring twice shall not create duplicates. | #1 to #4, #15 |
| BK-03 | Old `remmers-backup` files shall still restore. A file that is not a Home backup shall be rejected with a message. | #5 |
| BK-04 | The app shall ask the browser to keep its data permanently, show the last backup date in Settings, and show a backup reminder on the home screen when there is data and no backup in the last 14 days. | #15 |

## 6. Non-functional requirements

| ID | Requirement |
|---|---|
| NF-01 | **Platform:** iPhone Safari/Chrome as a home-screen web app; also usable in any modern desktop browser for testing. |
| NF-02 | **Hosting:** static files on GitHub Pages over HTTPS, using relative paths only. No build step and no third-party scripts. The only outside service is the Open-Meteo forecast used by Vis. |
| NF-03 | **Privacy:** all personal data stays on the phone (browser local storage). Vis sends only the chosen coastal spot's coordinates to Open-Meteo, not the phone's exact location. The site shall ask search engines not to index it (`noindex`, `robots.txt`). |
| NF-04 | **Usability:** readable while cooking, sheets stay above the keyboard. Everything tappable shall have a tap area of at least 44 by 44 points. Every button, box and tick box shall have its own name for screen readers. |
| NF-05 | **Look:** the existing fonts (Archivo Black, Libre Baskerville, Mr Dafoe) and colour scheme shall be kept consistent across pages. |
| NF-06 | **Updates:** app files shall open from the saved copy, and the page itself shall wait at most 3 seconds for the internet. A new version shall download in the background and show straight away if the app hasn't been touched yet, otherwise on the next open. A failed or error response shall never replace the saved copy. |
| NF-07 | **Offline:** the whole app shall open offline. Vis needs internet for new forecasts. |
| NF-08 | **Checks:** the tests in `tests/` shall pass, in Safari's engine and in Chrome, before a change goes live. They run by themselves on every pull request. |

## 7. Known gaps and open points

1. Data lives on one phone only. Backups and the reminder reduce the risk, but there is no sync.
2. Fasting goals do not alert when the app is closed. Kitchen timers can use the iPhone Clock as a backup.
3. Vis only covers the South African coast.
4. Recipes can only be added or edited by changing `recipes.js`, not in the app.

## 8. Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-17 | First issue, written from the app as built (PRs #1 to #9). |
| 1.1 | 2026-12-18 | Added the Salads category (RC-02). |
| 1.2 | 2026-12-21 | Added Vis (5.7), recipe scaling (RC-07, RC-08), the full-screen timer alarm and iPhone Clock backup (KT-05, KT-07), and backup of timer presets with a backup reminder (BK-01, BK-02, BK-04). Updated scope, privacy and offline. |
| 1.3 | 2026-12-22 | Faster opening on weak signal, protected offline copy, and Vis opens offline (VS-08, NF-06, NF-07). |
| 1.4 | 2026-12-22 | Undo for single grocery items, Clear ticked and timer presets; a warning when saving fails; backups are confirmed; hidden toasts no longer block taps (GR-03, GR-05, GR-06, GL-01, KT-03, BK-01). |
| 1.5 | 2026-12-22 | The same Hide/Show ticked button on recipes, the grocery list and to-do lists (GR-09, TD-03). Filled in remaining details from PRs #17 and #18 (GR-03, GR-05, GR-08, GL-01). |
| 1.6 | 2026-12-22 | List buttons in the same place on to-do lists and recipes as on the grocery list, and **Clear ticked** on all of them (GR-10, RC-04, TD-03). |
| 1.7 | 2026-12-22 | Added the Mussels side of Vis: lowest daylight tides for two weeks (VS-09 to VS-14). |
| 1.8 | 2026-12-22 | Added the unsafe key and even red hours with their exact limits (VS-06), and filled in Mussels details (scope, GR-03, VS-07, VS-10). |
| 1.9 | 2026-12-24 | Connected Eet with Vas, Lys and Vis: fast end and cooking time, and mussel ideas for holidays at the coast (MP-07 to MP-12, VS-08). Added a mussel recipe. |
| 1.10 | 2026-12-24 | Meals can be moved to another day, and every day can be breakfast, lunch or supper (MP-01, MP-06, MP-07, MP-09, MP-13, MP-14). |
| 1.11 | 2026-12-24 | Added the hour-by-hour strip to Mussels (VS-15). |
| 1.12 | 2026-12-24 | Added Work week and Holiday modes: cooking times, double batches and leftovers, planning a week in one tap, and the evening-before reminder (MP-15 to MP-20). Mussel ideas moved into Holiday (MP-04, MP-07, MP-08). |
| 1.13 | 2026-12-24 | Sturdier pop-ups, bigger tap areas, names for screen readers, and automatic tests (GR-11, NF-04, NF-05, NF-08). |
| 1.14 | 2026-12-24 | Paging between open recipes (RC-09, RC-07, GR-10). |
| 1.15 | 2026-12-25 | Cook Plan: several dishes per meal, a timed plan worked back from the serve time, oven clashes and saved plans (MP-21 to MP-26). |
| 1.16 | 2026-12-27 | Cooking times for every meal recipe and timers only start on ▶ (MP-23, MP-24); removed recipes leave saved data working (MP-26); shorter Eet tile text (MP-06); new Pot at home icon and fresh icon file names (UR-02, GR-08). |
| 1.17 | 2026-12-27 | Added **What can I make?**: tick what you have and see the recipes you can make now or with 1 or 2 things missing (RC-10 to RC-12). |
