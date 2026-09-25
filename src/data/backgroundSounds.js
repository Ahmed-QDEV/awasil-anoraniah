// ---------------------------------------------------------------------------
// backgroundSounds.js — the fixed list of background "nature sound" tracks
// the player can choose from (sidebar → "أصوات الطبيعة").
//
// This is a standalone setting, completely independent of the light/dark
// appearance mode — picking "صوت الليل" (Night Sound) does NOT switch the
// app to dark mode, and switching to dark mode does NOT change which sound
// is playing. Exactly three choices exist, each with its own fixed id and
// translation key (translations.js): 'off' (بدون — the default, nothing
// plays), 'morning' (صوت الصباح), and 'night' (صوت الليل).
//
// TO CHANGE A TRACK'S FILE: copy an audio file into public/media/ and update
// its `src` below. The extension may be omitted or "wrong" — .mp3 / .opus /
// .ogg / .m4a / .wav are all tried automatically (see src/utils/media.js).
//
// NOTHING PLAYS BY DEFAULT. The picker starts on "بدون" and the player must
// explicitly choose a track. Music is always paused while a lesson is open
// (to avoid distracting the child mid-activity) — see App.jsx.
//
// A track whose file can't be found is shown greyed-out with a
// "الملف غير موجود" note in the picker, so a wrong path is obvious.
// ---------------------------------------------------------------------------

export const BACKGROUND_SOUNDS = [
  { id: 'morning', labelKey: 'bgmMorning', src: '/media/bgm-light.mp3' },
  { id: 'night', labelKey: 'bgmNight', src: '/media/bgm-dark.mp3' },
]
