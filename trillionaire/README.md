# Trillionaire

A pixel art daily finance trivia game. A bull rides a hot-air balloon toward the moon as your net worth grows. Miss a prompt and a bear drags it down. Seven "Name a..." prompts, 25 seconds each. Rare answers multiply your net worth more, from $1 up to $1 trillion.

It is a plain static site with no build step. Open `index.html`, or put this folder on any static host.

| File | What it holds |
| --- | --- |
| `prompts.js` | Prompts and accepted answers, by rarity |
| `engine.js` | Matching, scoring, daily and random picks |
| `scene.js` | Pixel art city, sky and balloon |
| `app.js`, `index.html`, `style.css` | The screens |
| `config.js` | Instagram handle and site address (blank until they exist) |
| `reel/` | First reel, plus the script that renders it |
| `instagram/` | Profile picture, how-to-play slides, bio and captions |

Run the rule tests with `node --test engine.test.js`, and a full playthrough in a real browser with `node browser-check.js` (needs Playwright).

## Launch

The game is locked until December 31, 2026, midnight in each player's time zone. Add `#preview` to the address to play early. The date is `EPOCH` in `engine.js`; the wording is in `app.js`.

## Past games

Every daily game since December 31, 2026 can be replayed from the menu. Past games are worked out from the prompt bank, so there is no server. That also means adding, removing or reordering prompts, or moving one between lists, changes what past days contain.

## Before you edit

- Adding, removing or reordering prompts changes which prompts fall on which day, and what a random game code loads. Adding answers to an existing prompt is safe.
- Each game is 4 everyday prompts and 3 finance ones, set by the two lists at the end of `prompts.js`. That gives 7 days of daily games before prompts come back in a new mix. Prompts on neither list are too niche and aren't used.
- Wrong guesses are free. Only running out of time costs money.
- Rarity is hand-set. There is no server, so it isn't measured from players, and records live in each player's browser.
- Lists such as Treasury Secretaries, Fed chairs and euro countries need a check when the real world changes.
