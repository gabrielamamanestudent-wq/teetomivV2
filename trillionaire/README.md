# Trillionaire

A pixel art daily finance trivia game. A bull rides a hot-air balloon toward the moon as your net worth grows. Miss a prompt and a bear drags it down. Seven "Name a..." prompts, 25 seconds each. Rare answers multiply your net worth more, from $1 up to $1 trillion.

It is a plain static site with no build step. Open `index.html`, or put this folder on any static host.

| File | What it holds |
| --- | --- |
| `prompts.js` | Prompts, accepted answers by rarity, and the category lists |
| `more.js` | About 12,000 extra answers from public lists. Built by `tools/build-more.py`, so don't edit it by hand |
| `engine.js` | Matching, scoring, daily and random picks |
| `scene.js` | Pixel art city, sky and balloon |
| `app.js`, `index.html`, `style.css` | The screens |
| `config.js` | Instagram handle and site address (blank until they exist) |
| `reel/` | First reel, plus the script that renders it |
| `instagram/` | Profile picture, how-to-play slides, bio and captions |

Run the rule tests with `node --test engine.test.js`, and a full playthrough in a real browser with `node browser-check.js` (needs Playwright).

## Launch

The posting plan is in `instagram/LAUNCH.md`. Visit counting uses Vercel Analytics, which has to be turned on in the Vercel project.

The game is locked until December 29, 2026, midnight in each player's time zone. Add `#preview` to the address to play early. The date is `EPOCH` in `engine.js`; the wording is in `app.js`.

## Categories

Players can pick a category for random games. Each one is a list of prompt ids in `CATS`, near the end of `prompts.js`. A category game's code has six characters, and the first says which category.

To refresh the public lists, run `python3 tools/build-more.py` and then the tests. Licenses are in `tools/LICENSES.txt`.

## After changing any file

Run `node tools/stamp.js`, then the tests. It keeps a cached page from loading files that don't match it.

## Past games

Every daily game since December 29, 2026 can be replayed from the menu. Past games are worked out from the prompt bank, so nothing is stored on a server. That also means adding, removing or reordering prompts, or moving one between lists, changes what past days contain.

## Before you edit

- Adding, removing or reordering prompts changes which prompts fall on which day, and what a random game code loads. Adding answers to an existing prompt is safe.
- Each game is 4 everyday prompts and 3 finance ones, set by the two lists at the end of `prompts.js`. A daily prompt rests at least a week before it can come back, and prompts that are too alike (`CLASH` in `prompts.js`) never share a daily game. Prompts on neither list only show up when someone picks a category.
- Wrong guesses are free. Only running out of time costs money.
- Rarity is hand-set. It isn't measured from players, and records live in each player's browser.
- Lists such as Treasury Secretaries, Fed chairs and euro countries need a check when the real world changes.

## Random games don't repeat

A game code is a deck plus a game number. The letters before the last one shuffle every prompt into a deck, and the last letter picks one game of seven from it. A player finishes a deck before starting a new one, so prompts don't come back until the deck runs out: 13 games or more for a mix, at least 3 in a category.

## The AI referee

Answers on our lists count instantly. Anything else goes to `api/judge.js`, which asks Claude whether it's right and how rare it is, and the clock stops while it checks. If the AI names something already on our list, our own rating is used. Verdicts are cached for a month, so the same answer comes back fast the next time.

The AI also gets what Wikipedia says about the answer. It only runs on Vercel, and only once the project has an `ANTHROPIC_API_KEY` environment variable. Never put the key in this repo. Set a monthly spend limit on it. Without a key, or if the AI is slow, the game uses the Wikipedia lookup below.

`prompts2.js` holds the second batch of questions in a more compact format. The first lines of the file explain it. Run every test with `node --test`.

## Spelling and the Wikipedia lookup

The matcher in `engine.js` forgives typos, plurals, words that repeat the question, and words spelled the way they sound. `FIX` holds misspellings it can't work out alone.

`lookup.js` searches Wikipedia for answers that aren't on the lists. It's free and needs no key, so it works on every copy of the site. A page counts when its description or categories match what the question asks for (`KIND`), and how many people read it sets the rarity. Closed lists such as US states don't use it. The player's browser sends the typed answer straight to Wikipedia.

## Where the live site comes from

Vercel publishes https://www.trillionaire.site from a separate repo, `trillionaire.game`. A change only goes live once it's pushed there too.
