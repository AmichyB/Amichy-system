# ממלכת הבועות (Bubble Kingdom)

A Hebrew, voice-driven shower game for a young child. The fairy Noni talks (recorded voice), asks questions and listens for spoken answers while the child undresses, sets the water, washes hair, soaps, rinses and brushes teeth. The owner is the parent; they write in Hebrew, so answer in Hebrew. The child cannot touch the screen in the shower: everything must work by voice, and move on by itself when nothing is heard.

## Layout

| Path | What it is |
|---|---|
| `index.html` | Markup and CSS only. Lists the scripts: `adventures/common.js`, one line per adventure, then `game.js`. |
| `game.js` | The engine: screens, voice out, listening, the shower flow (`adventure()`), admin screen, painted scene. Knows no story text. |
| `adventures/common.js` | The registry (`STORY.add / get / list`) and everything shared by all adventures: host lines, colours, riddles, bonus missions, default titles. |
| `adventures/bubbles.js` | The Bubble Kingdom adventure: places, villains, creatures, spells, potions, treasures, story lines. |
| `audio/f/` | One `<line id>.mp3` per line, girl's voice. Shared lines and the Bubble Kingdom live here together. A new adventure uses `audio/<id>/f/`. |
| `sw.js`, `manifest.webmanifest`, `icon*.png` | Installable app and offline use, outside Claude only. |
| `tools/` | `build-artifact.js`, `lines.js`, `cut.py`, `test/`. |

No build step for the site itself: it is a static folder.

## Where it runs

1. **Claude artifact** (what the family uses today). One-file build of the page plus the audio files. Inside the artifact the game uses Claude capabilities: `dictation` (speech to text, far better Hebrew than the browser), `sample` (Claude interprets unclear answers), `db` (admin settings, notes and the hearing log, shared across devices), `user`, `tts` (boy mode only). Dictation exists only in Chrome/desktop and only for people in the owner's organisation; in the Claude mobile app it is absent, and the home screen then says so.
2. **Standalone** (any static host, for example GitHub Pages): installable, works offline after the first visit, real wake lock. Listening falls back to the browser's `SpeechRecognition` (`he-IL`); no Claude interpretation.

## Adding an adventure

The shower flow is fixed (prepare, get wet, magic word, hair, soap, riddle, bonus, rinse, towel, teeth). An adventure is a new story over that flow.

1. Copy `adventures/bubbles.js` to `adventures/<id>.js`. Change `id`, `title`, `emoji`, `audio:'audio/<id>/f/'`, and rewrite the lists and texts. Keep the same line ids and template keys; `node tools/lines.js <id>` reports anything missing.
2. Add `<script src="adventures/<id>.js"></script>` to `index.html` before `game.js`, and the file to `FILES` in `sw.js`.
3. Record: `node tools/lines.js <id> --missing --json` gives every line still without a recording (text already in the girl's form).
4. `sh tools/test/all.sh`, then publish (below).

Rules of the format:
- Text markers: `[f|m]` by the player's gender, `<f|m>` by the list item's gender (`f:1`), `{=field}` a field of the list item (templates only), `{name}` the player's name (end screen only; recordings never contain the name).
- Generated lines get their id from the item's position (`cn_0`, `pot_2`, …; kingdoms use their `id`: `k_forest`). **Only append to a list. Reordering or deleting an item breaks the match with its recording.**
- An adventure may leave out `COLORS`, `RIDDLES`, `BONUS`, `PARTS`, `missions`, `labels`, `end`: they come from `common.js`. If it defines its own list, it records that list's lines in its own folder.
- A kingdom needs `id`, `name`, `sky` (3 colours), `hill` (2), `glow`, and optionally `deco`: `clouds | forest | ice | stars | sunset`.
- After replacing a recording, raise the adventure's `v` (or `v` in `common.js`) so installed copies fetch the new file.
- With two or more adventures the home screen shows a chooser (with "surprise") and the admin screen a switch.

## Recording lines (ElevenLabs connector)

- `creative_generate_speech`, model `eleven_v4`, voice Maya `DwEX1bYIaaaG9Hn19vOi`, `generations_count: 1`. Join several lines of one take with ` [pause] ` and put the delivery tag first (`[warmly] …`). Poll `creative_get_flow_run_status` for the file URL and word timestamps.
- **Generations cost the owner's credits. Never repeat a generation call to retry.**
- Cut a take into clips: `python3 tools/cut.py <take.mp3> <out dir> <id1,id2,…> <t1,t2,…>` (approximate pause times; it snaps to silence, trims, normalises, 64 kbps mono).
- You cannot hear the result. Say so, and ask the owner to listen (admin screen → ▶ next to each line; they can write a note under a line).

Hebrew pronunciation lessons so far:
- Niqqud helps some words (קֶצֶף, הַיַּנְשׁוּפָה) and breaks neighbours. A phonetic respelling often works better (הִצְלַחְטְ for the feminine "hitzlakht", אָוָוה קוּשׁ for a-VA-kush, נָאזֵילוּשׁ).
- Past-tense second person defaults to masculine. Prefer wording that is not gendered ("סיימנו?" rather than "סיימת?", "שמעתי:" rather than "אמרת:").
- When a word keeps failing, change the wording instead of fighting it.
- Splicing words between takes is audible. Re-record the whole sentence.

## Listening (the fragile part)

- Two ears: `ear.D` (Claude dictation, one session for the whole adventure, can only be opened from a tap) and `ear.sr` (browser recognition, used when dictation is absent or asleep).
- **Echo.** The fairy's voice reaches the microphone. A phrase that begins before her echo can have faded (`echoWait()`, measured during the game) has her words cut off its front (`cutEcho`), and never counts as "some answer" on its own. Without this her own "תגידי קדימה נוני" or "עוד קצת" answers for the child.
- "No / wait / more" words are checked before "yes" words. A near-miss on a choice is confirmed with "שמעתי: X. נכון?".
- When dictation closes mid-game (screen off, Stop pressed, service error) a banner asks for one tap. The game keeps going on its timers meanwhile.
- The screen is kept on with the wake lock, and where the page may not use it (the artifact frame) with two tiny playing videos.
- Start is disabled until the page knows which ear it has.
- **Hearing log**: every answer (what was heard, what was understood, how) and technical events (ear opened/closed and why, screen off, echo filtered, device). Admin screen → "יומן שמיעה". In the artifact it is stored in the `db` collection `log` (owner/editors only); read it with `ArtifactData` to diagnose a bad session before changing anything.

## Tests

`sh tools/test/all.sh` (needs the pre-installed Playwright). `playthrough` a whole adventure, `speech` spoken answers through a fake recogniser, `claude` a fake dictation (echo, sleeping microphone, held Start), `packs` a second adventure, `admin` the admin screen. They prove the logic, not real microphones: nothing here can hear, and real phones, shower noise and the real dictation service are only tested by the owner.

## Publishing the artifact

1. Find the artifact (title "ממלכת הבועות") with the Artifact tool's `list`. Do not commit its link: the repository is public.
2. `node tools/build-artifact.js <scratchpad>/bubble-kingdom.html <artifact link>`.
3. Publish that file with `url` set, `root` = the repository, and `files` = only the audio files that changed (others are kept). Leave `capabilities` out to keep the stored ones (`tts`, `dictation`, `sample`, `user`, `db` with `log` readable and writable by admins only).

## Git

Work on the branch named in the session instructions, commit, push. No pull request unless asked.
