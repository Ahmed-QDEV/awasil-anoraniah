# Release history

A chronological record of how the project evolved, version by version. Newest first.

**Notes on this record**

- Version numbers 0.1.0 to 1.0.0 are **placeholders assigned retroactively**; the original versions were not numbered (`package.json` carried a template number). 1.0.1, 1.0.2 and 1.0.3 keep their original numbers.
- The date shown for each version is the modification date of its newest file.
- The history is **linear, with no branches**, in the order the versions were supplied.
- **Audio files are not stored in this repository** (they are large); add them locally in `public/media/`.
- Private data was removed from every version before publishing: the support WhatsApp number is now read from `VITE_WHATSAPP_NUMBER`.
- The project is released under the **MIT License** (see `LICENSE`). The license file was added to every version retroactively, so each tag carries it.
- "Basis of description" says whether a description comes from the version's own changelog or was inferred by comparing files.
- The application's own documentation (`README.md`, `GUIDE.md`, `CHANGELOG.md`) is in Arabic and is kept exactly as shipped with each version.

## Versions so far

| Version | Date | Title |
|---|---|---|
| 1.0.3 | 2026-12-17 | Release documentation, build guard and preparation for public release |
| 1.0.2 | 2026-10-25 | Merge of the 13-change batch into everything in 1.0.1 |
| 1.0.1 | 2026-10-16 | Play atmosphere, section backgrounds, completion frames, hierarchical back navigation and simpler audio |
| 1.0.0 | 2026-10-16 | One-time enforcement of the new default audio settings |
| 0.7.0 | 2026-10-15 | Header wave, background-audio lifecycle and sidebar adjustments |
| 0.6.0 | 2026-10-03 | Quick-test fixes, page transitions removed, font and sound settings |
| 0.5.0 | 2026-09-27 | Scroll bug fix and a redesigned quick-test flow |
| 0.4.0 | 2026-09-25 | Nature sounds, section cards, green theme, new quick test and smoother puzzle |
| 0.3.0 | 2026-09-18 | New spelling lessons, section colours and lesson ordering (74 lessons) |
| 0.2.0 | 2026-09-13 | Lesson restructuring and game improvements (69 lessons) |
| 0.1.0 | 2026-09-07 | First version: the Noorani Qaida games platform (76 lessons) |

---

## Version 1.0.3 — Release documentation, build guard and preparation for public release

**Date:** 2026-12-17  
**Source:** `(produced in this conversation)`  
**Basis of description:** Taken from the changelog shipped with the version itself

- A single place for the version in `package.json`, injected at build time and shown in the sidebar.
- New `scripts/check-release.mjs` stops the build when the version, changelog or README disagree, when a version number is typed by hand, when offline support is broken, when translation keys differ, or when a phone number is written in the code.
- Standing working rules and a release checklist in `README.md`, and the lesson count corrected to 71.
- The support WhatsApp number is no longer in the code: it is read from `VITE_WHATSAPP_NUMBER` (see `.env.example`) and the button is hidden when it is empty.
- `.gitignore` excludes audio files and `.env`. No change to lessons or games.

## Version 1.0.2 — Merge of the 13-change batch into everything in 1.0.1

**Date:** 2026-10-25  
**Source:** `anoraniah_1_0_2_-_Copy.zip`  
**Basis of description:** Taken from the changelog shipped with the version itself

- Fix in the letters quiz: the letter ح (ḥā) was shown where ه (hā) was intended.
- "Completed" state in the quick test: progress is saved and a badge appears on the category card.
- Improvements to the matching game and a celebration ring on the win screen.
- Performance monitoring (FPS) with automatic easing (`performanceMonitor.js`).
- Share prompt at the twelfth lesson (`ShareMilestoneModal.jsx`).
- The lesson "Matching: soft letters 3" was removed (72 to 71).
- The merge with the other branch happened before this history began; here this version appears as a later commit on top of 1.0.1, with no branches.

## Version 1.0.1 — Play atmosphere, section backgrounds, completion frames, hierarchical back navigation and simpler audio

**Date:** 2026-10-16  
**Source:** `anoraniah_1_0_1.zip`  
**Basis of description:** Taken from the changelog shipped with the version itself

- Play atmosphere: a glow from the bottom of the screen and drifting dust.
- Section cards with animated backgrounds of Arabic letters that suit each section, and a unique completion frame per section.
- Fix for the PWA share-menu icon, and a new icon set (favicon, apple-touch, maskable).
- Smart suggestion for enabling audio, and removal of the main "sound" switch with migration of the old `app-muted` key.
- Hierarchical back navigation between screens.
- First version that includes the media folder: 76 images and the audio files. The two puzzle lessons were removed (74 to 72).

## Version 1.0.0 — One-time enforcement of the new default audio settings

**Date:** 2026-10-16  
**Source:** `anoraniah-updated-19.zip`  
**Basis of description:** Taken from the changelog shipped with the version itself

- A one-time migration forces sound **on** and background sound **off** for users whose stored value looked like a deliberate mute.
- Afterwards any choice the user makes is respected (flag `audio-defaults-migrated-v1`).
- Small change: only 3 files (`audioManager.js`, translations and the changelog). This is the last version before 1.0.1.

## Version 0.7.0 — Header wave, background-audio lifecycle and sidebar adjustments

**Date:** 2026-10-15  
**Source:** `anoraniah-updated-18.zip`  
**Basis of description:** Taken from the changelog shipped with the version itself

- An animated wave in the header replaces the static colour bar.
- Audio pauses and resumes when the user switches away from the page and back (page-visibility listener).
- Sidebar reordered, and "Nature sounds" is always shown.
- Default font size is "large" for new users.

## Version 0.6.0 — Quick-test fixes, page transitions removed, font and sound settings

**Date:** 2026-10-03  
**Source:** `anoraniah-updated-17.zip`  
**Basis of description:** Taken from the changelog shipped with the version itself

- Quick test: audio is cleaned up on exit, the timer is 10 seconds, and a wrong answer is shown in red.
- Page transition animations removed, and the default font changed to fix shadda overlapping kasra tanween.
- Sound settings moved into the sidebar, replacing the old mute switch.
- Two merges restored the `opus` audio format and the image fields in `lessons.js` (40 audio paths, 75 of 76 images), with `image/26.jpg` deliberately left out.
- Note: the original sidebar text said "Version 1.0.0"; here it was set to 0.6.0 to match the placeholder version number.

## Version 0.5.0 — Scroll bug fix and a redesigned quick-test flow

**Date:** 2026-09-27  
**Source:** `anoraniah-updated-14.zip`  
**Basis of description:** Taken from the changelog shipped with the version itself

- Root-cause fix for the scrolling bug after leaving a game (caused by `AnimatePresence` in `App.jsx`), with proper cleanup in `GameContainer`, `WinModal` and the quick test.
- Quick test: the "Ready" screen was removed, the question area expands and collapses, the 7-second timer starts with the actual audio, a three-state sound button, automatic playback for every question, and a green glow for the correct answer.
- The first question's audio no longer plays automatically.

## Version 0.4.0 — Nature sounds, section cards, green theme, new quick test and smoother puzzle

**Date:** 2026-09-25  
**Source:** `anoraniah-updated-11.zip`  
**Basis of description:** Taken from the changelog shipped with the version itself

- Fix for missing audio/image files: `media.js` now tries the available file extensions automatically, plus a `SmartImage` component.
- Background sound picker: "Music" became "Nature sounds" (`BackgroundMusicPicker`), the mute button was removed from the header, and background sound is no longer tied to dark mode.
- Cards for the ten sections, and a "green" theme replacing "ruby".
- Quick-test flow reworked, and smoother drag and drop in the puzzle game.
- Translations for the new terms in all five languages.

## Version 0.3.0 — New spelling lessons, section colours and lesson ordering (74 lessons)

**Date:** 2026-09-18  
**Source:** `anoraniah-updated_1.zip`  
**Basis of description:** Inferred by comparing the files (this version ships no changelog)

- 5 new letter-building lessons: spelling with tanween, long-vowel letters, sukoon and shadda (two parts). Total: 74 lessons.
- Two new files: `categoryColors.js` (section colours) and `lessonOrdering.js` (lesson order and next/previous navigation).
- 27 files modified: header, sidebar, animated background, win modal, font scale, audio manager and almost every game.
- The sidebar now shows a version line and a sponsor credit (first appears in this version).

## Version 0.2.0 — Lesson restructuring and game improvements (69 lessons)

**Date:** 2026-09-13  
**Source:** `anoraniah-updated.zip`  
**Basis of description:** Inferred by comparing the files (this version ships no changelog)

- Lesson content reorganised (76 to 69): the scattered ordering lessons were merged into broader spelling (anagram) lessons, and the letter-building lesson was split into spoken and written parts.
- New lessons for the soft letters (huroof al-leen): matching (3 lessons), sorting long-vowel letters from soft letters (4 lessons) and spelling of soft letters.
- Improvements to all eight games and to `gameData.js`, `gameTypes.js`, the lesson list and the translations (16 files modified), plus an updated `GUIDE.md`.

## Version 0.1.0 — First version: the Noorani Qaida games platform (76 lessons)

**Date:** 2026-09-07  
**Source:** `anoraniah.zip`  
**Basis of description:** Inferred by comparing the files (this version ships no changelog)

- Oldest version available and the starting point of the history. A React + Vite + Tailwind app that runs entirely in the browser, with no server.
- 76 lessons across 8 game types: memory match 23, anagram spelling 26, ordering 10, quick test 6, group sorting 4, equation (letter building) 3, puzzle 2, find-the-match 2.
- Core structure already in place: lessons in `src/data/lessons.js`, translations, the lesson-manifest generator, PWA setup and `GUIDE.md`.
