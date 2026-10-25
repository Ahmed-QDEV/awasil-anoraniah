// ---------------------------------------------------------------------------
// motivationalPhrases.js — the two pools of encouraging Arabic phrases used
// across the win/result screens:
//   - COMPLETION_PHRASES: shown on every successful lesson completion (the
//     shared WinModal, and MemoryMatch's special perfect-score screen).
//   - RETRY_PHRASES: shown specifically when QuickTest finishes with LESS
//     than a perfect score — encouraging another attempt, not celebrating.
// Each pool's own pick*() picks a FRESH random phrase every call (no "don't
// repeat the last one" memory — repetition across different play sessions
// is fine, and tracking "last shown" would add state for very little gain
// here).
// ---------------------------------------------------------------------------

export const COMPLETION_PHRASES = [
  'أحسنت صنعًا! أنت نجم متألق 🌟',
  'رائع! استمر على هذا النجاح',
  'ما شاء الله، أداء مذهل!',
  'بطل! أنت تتقدم خطوة بخطوة',
  'عمل رائع، أنت تستحق كل التقدير',
  'إنجاز جميل! واصل التقدم',
  'أنت مجتهد وهذا واضح في نتيجتك',
  'تهانينا! درس آخر أتقنته بنجاح',
  'فخورون بك، استمر في التعلم',
  'نتيجة تستحق الاحتفال!',
  'عقلك يتعلم ويكبر كل يوم، أحسنت',
  'خطوة أخرى نحو إتقان القاعدة النورانية!',
]

export const RETRY_PHRASES = [
  'أنت قريب جدًا! حاول مرة أخرى وستصل للعلامة الكاملة',
  'لا بأس، كل محاولة تجعلك أفضل — هيا من جديد!',
  'بقي القليل فقط لتحقيق العلامة الكاملة، أنت تستطيع!',
  'استمع جيدًا وحاول مرة أخرى، أنت على الطريق الصحيح',
  'لا تستسلم! محاولة أخرى وستحقق النتيجة الكاملة',
  'كل بطل يحاول أكثر من مرة — جرّب مجددًا!',
]

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}

export function pickCompletionPhrase() {
  return pickRandom(COMPLETION_PHRASES)
}

export function pickRetryPhrase() {
  return pickRandom(RETRY_PHRASES)
}
