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
| 0.1.0 | 2026-09-07 | First version: the Noorani Qaida games platform (76 lessons) |

---

## Version 0.1.0 — First version: the Noorani Qaida games platform (76 lessons)

**Date:** 2026-09-07  
**Source:** `anoraniah.zip`  
**Basis of description:** Inferred by comparing the files (this version ships no changelog)

- Oldest version available and the starting point of the history. A React + Vite + Tailwind app that runs entirely in the browser, with no server.
- 76 lessons across 8 game types: memory match 23, anagram spelling 26, ordering 10, quick test 6, group sorting 4, equation (letter building) 3, puzzle 2, find-the-match 2.
- Core structure already in place: lessons in `src/data/lessons.js`, translations, the lesson-manifest generator, PWA setup and `GUIDE.md`.
