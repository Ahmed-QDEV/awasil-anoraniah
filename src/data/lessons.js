import { normalizeLessons } from '../utils/gameData.js'

// ============================================================================
// منهج القاعدة النورانية — النسخة التعليمية المُحكَّمة
// ============================================================================
// المبادئ التعليمية:
// 1. Equation: تُعلّم القاعدة صراحة (مُكوّن + مُكوّن = ناتج)
// 2. FindMatch: تربط السمع بالكتابة (تمييز صوتي دقيق)
// 3. Anagram: كلمات قرآنية حقيقية للحفظ والفهم
// 4. MemoryMatch: أزواج ذات علاقة تعليمية (اسم↔شكل / صوت↔صورة)
// 5. GroupSorting: تصنيف منطقي يُرسّخ الفهم
// 6. Ordering: ترتيب منطقي (أبجدي / تسلسلي)
// ============================================================================

const rawLessons = [

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم الأول: الحروف الهجائية المفردة
  // ═══════════════════════════════════════════════════════════════════════════

  // أ. التطابق: اسم الحرف ↔ شكل الحرف (5 مراحل)
  {
    id: 'l1a-mufrada-match-1',
    lessonName: 'التطابق: من ألف إلى خا',
    category: 'الحروف الهجائية المفردة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'ألف' }, card2: { content: 'ا' } },
      { card1: { content: 'با' }, card2: { content: 'ب' } },
      { card1: { content: 'تا' }, card2: { content: 'ت' } },
      { card1: { content: 'ثا' }, card2: { content: 'ث' } },
      { card1: { content: 'جيم' }, card2: { content: 'ج' } },
      { card1: { content: 'حا' }, card2: { content: 'ح' } },
      { card1: { content: 'خا' }, card2: { content: 'خ' } },
    ],
  },
  {
    id: 'l1a-mufrada-match-2',
    lessonName: 'التطابق: من دال إلى شين',
    category: 'الحروف الهجائية المفردة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'دال' }, card2: { content: 'د' } },
      { card1: { content: 'ذال' }, card2: { content: 'ذ' } },
      { card1: { content: 'را' }, card2: { content: 'ر' } },
      { card1: { content: 'زا' }, card2: { content: 'ز' } },
      { card1: { content: 'سين' }, card2: { content: 'س' } },
      { card1: { content: 'شين' }, card2: { content: 'ش' } },
    ],
  },
  {
    id: 'l1a-mufrada-match-3',
    lessonName: 'التطابق: من صاد إلى غين',
    category: 'الحروف الهجائية المفردة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'صاد' }, card2: { content: 'ص' } },
      { card1: { content: 'ضاد' }, card2: { content: 'ض' } },
      { card1: { content: 'طا' }, card2: { content: 'ط' } },
      { card1: { content: 'ظا' }, card2: { content: 'ظ' } },
      { card1: { content: 'عين' }, card2: { content: 'ع' } },
      { card1: { content: 'غين' }, card2: { content: 'غ' } },
    ],
  },
  {
    id: 'l1a-mufrada-match-4',
    lessonName: 'التطابق: من فا إلى نون',
    category: 'الحروف الهجائية المفردة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'فا' }, card2: { content: 'ف' } },
      { card1: { content: 'قاف' }, card2: { content: 'ق' } },
      { card1: { content: 'كاف' }, card2: { content: 'ك' } },
      { card1: { content: 'لام' }, card2: { content: 'ل' } },
      { card1: { content: 'ميم' }, card2: { content: 'م' } },
      { card1: { content: 'نون' }, card2: { content: 'ن' } },
    ],
  },
  {
    id: 'l1a-mufrada-match-5',
    lessonName: 'التطابق: هاء، واو، يا، همزة',
    category: 'الحروف الهجائية المفردة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'ها' }, card2: { content: 'ه' } },
      { card1: { content: 'واو' }, card2: { content: 'و' } },
      { card1: { content: 'يا' }, card2: { content: 'ي' } },
      { card1: { content: 'همزة' }, card2: { content: 'ء' } },
    ],
  },

  // ب. فرز المجموعات: مفخمة vs مرققة
  {
    id: 'l1b-mufrada-fara',
    lessonName: 'فرز الحروف: المفخمة والمرققة',
    category: 'الحروف الهجائية المفردة',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'مفخمة',
        items: [
          { content: 'ق' }, { content: 'ط' }, { content: 'ظ' },
          { content: 'خ' }, { content: 'ص' }, { content: 'غ' }, { content: 'ض' },
        ],
      },
      {
        name: 'مرققة',
        items: [
          { content: 'ك' }, { content: 'د' }, { content: 'ذ' },
          { content: 'ح' }, { content: 'س' }, { content: 'ع' }, { content: 'ت' },
        ],
      },
    ],
  },

  // ج. ترتيب الحروف أبجدياً (5 مراحل)
  {
    id: 'l1c-mufrada-order-1',
    lessonName: 'ترتيب الحروف: من ألف إلى ثاء',
    category: 'الحروف الهجائية المفردة',
    gameType: 'Ordering',
    data: [
      { content: 'ا' }, { content: 'ب' }, { content: 'ت' }, { content: 'ث' },
    ],
  },
  {
    id: 'l1c-mufrada-order-2',
    lessonName: 'ترتيب الحروف: من جيم إلى ذال',
    category: 'الحروف الهجائية المفردة',
    gameType: 'Ordering',
    data: [
      { content: 'ج' }, { content: 'ح' }, { content: 'خ' },
      { content: 'د' }, { content: 'ذ' },
    ],
  },
  {
    id: 'l1c-mufrada-order-3',
    lessonName: 'ترتيب الحروف: من راء إلى ضاد',
    category: 'الحروف الهجائية المفردة',
    gameType: 'Ordering',
    data: [
      { content: 'ر' }, { content: 'ز' }, { content: 'س' },
      { content: 'ش' }, { content: 'ص' }, { content: 'ض' },
    ],
  },
  {
    id: 'l1c-mufrada-order-4',
    lessonName: 'ترتيب الحروف: من طاء إلى قاف',
    category: 'الحروف الهجائية المفردة',
    gameType: 'Ordering',
    data: [
      { content: 'ط' }, { content: 'ظ' }, { content: 'ع' },
      { content: 'غ' }, { content: 'ف' }, { content: 'ق' },
    ],
  },
  {
    id: 'l1c-mufrada-order-5',
    lessonName: 'ترتيب الحروف: من كاف إلى ياء',
    category: 'الحروف الهجائية المفردة',
    gameType: 'Ordering',
    data: [
      { content: 'ك' }, { content: 'ل' }, { content: 'م' },
      { content: 'ن' }, { content: 'ه' }, { content: 'و' }, { content: 'ي' },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم الثاني: الحروف الهجائية المركبة
  // ═══════════════════════════════════════════════════════════════════════════

  // أ. العثور على التطابق: ربط السمع بالكتابة
  {
    id: 'l2a-murakkaba-findmatch',
    lessonName: 'العثور على التطابق: الحروف المركبة',
    category: 'الحروف الهجائية المركبة',
    gameType: 'FindMatch',
    data: [
      { prompt: { type: 'audio', content: '/media/l2_yathnoon.mp3' }, answer: { content: 'يا ثا نون' } },
      { prompt: { type: 'audio', content: '/media/l2_bakhta.mp3' }, answer: { content: 'با خا تا' } },
      { prompt: { type: 'audio', content: '/media/l2_noon_qaf_ra.mp3' }, answer: { content: 'نون قاف را' } },
      { prompt: { type: 'audio', content: '/media/l2_ta_fa_dhal.mp3' }, answer: { content: 'تا فا ذال' } },
      { prompt: { type: 'audio', content: '/media/l2_tha_ta.mp3' }, answer: { content: 'ثا طا' } },
    ],
  },

  // ب. ترتيب أسماء الحروف المركبة (4 دروس)
  {
    id: 'l2b-murakkaba-order-1',
    lessonName: 'ترتيب: با، نون، لام',
    category: 'الحروف الهجائية المركبة',
    gameType: 'Ordering',
    data: [
      { content: 'با' }, { content: 'نون' }, { content: 'لام' },
    ],
  },
  {
    id: 'l2b-murakkaba-order-2',
    lessonName: 'ترتيب: تاء، يا، نون',
    category: 'الحروف الهجائية المركبة',
    gameType: 'Ordering',
    data: [
      { content: 'تاء' }, { content: 'يا' }, { content: 'نون' },
    ],
  },
  {
    id: 'l2b-murakkaba-order-3',
    lessonName: 'ترتيب: يا، هاء، باء',
    category: 'الحروف الهجائية المركبة',
    gameType: 'Ordering',
    data: [
      { content: 'يا' }, { content: 'هاء' }, { content: 'باء' },
    ],
  },
  {
    id: 'l2b-murakkaba-order-4',
    lessonName: 'ترتيب: باء، كاف، تاء',
    category: 'الحروف الهجائية المركبة',
    gameType: 'Ordering',
    data: [
      { content: 'باء' }, { content: 'كاف' }, { content: 'تاء' },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم الثالث: الحروف المقطعة
  // ═══════════════════════════════════════════════════════════════════════════

  // أ. العثور على المطابق: صوت مقطع ↔ نص مقطع
  {
    id: 'l3a-muqattaa-findmatch',
    lessonName: 'العثور على المطابق: الحروف المقطعة',
    category: 'الحروف المقطعة',
    gameType: 'FindMatch',
    data: [
      { prompt: { type: 'audio', content: '/media/l3_tasm.mp3' }, answer: { content: 'طسم' } },
      { prompt: { type: 'audio', content: '/media/l3_alif_lam_mim_ra.mp3' }, answer: { content: 'الم' } },
      { prompt: { type: 'audio', content: '/media/l3_ha_mim.mp3' }, answer: { content: 'حم' } },
      { prompt: { type: 'audio', content: '/media/l3_qaf_fatha.mp3' }, answer: { content: 'ق' } },
      { prompt: { type: 'audio', content: '/media/l3_alif_lam_ra.mp3' }, answer: { content: 'الر' } },
    ],
  },

  // ب. ألعاب Puzzle — صور للحروف المقطعة
  {
    id: 'l3b-muqattaa-puzzle-1',
    lessonName: 'لغز الحروف المقطعة ١',
    category: 'الحروف المقطعة',
    gameType: 'Puzzle',
    data: { imageUrl: '/media/l3b_puzzle_kaf_ha_ya_ain_sad.png' },
  },
  {
    id: 'l3b-muqattaa-puzzle-2',
    lessonName: 'لغز الحروف المقطعة ٢',
    category: 'الحروف المقطعة',
    gameType: 'Puzzle',
    data: { imageUrl: '/media/l3b_puzzle_ain_seen_qaf.png' },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم الرابع: الحروف المتحركة
  // ═══════════════════════════════════════════════════════════════════════════

  // أ. التطابق: إتقان رؤية الحرف المتحرك (5 مراحل)
  {
    id: 'l4a-mutaharrika-match-1',
    lessonName: 'التطابق: الحروف المتحركة ١',
    category: 'الحروف المتحركة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'بِ' }, card2: { content: 'بِ' } },
      { card1: { content: 'جُ' }, card2: { content: 'جُ' } },
      { card1: { content: 'رَ' }, card2: { content: 'رَ' } },
      { card1: { content: 'ظَ' }, card2: { content: 'ظَ' } },
      { card1: { content: 'صُ' }, card2: { content: 'صُ' } },
    ],
  },
  {
    id: 'l4a-mutaharrika-match-2',
    lessonName: 'التطابق: الحروف المتحركة ٢',
    category: 'الحروف المتحركة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'قَ' }, card2: { content: 'قَ' } },
      { card1: { content: 'فِ' }, card2: { content: 'فِ' } },
      { card1: { content: 'كُ' }, card2: { content: 'كُ' } },
      { card1: { content: 'لَ' }, card2: { content: 'لَ' } },
      { card1: { content: 'ءِ' }, card2: { content: 'ءِ' } },
    ],
  },
  {
    id: 'l4a-mutaharrika-match-3',
    lessonName: 'التطابق: الحروف المتحركة ٣',
    category: 'الحروف المتحركة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'دُ' }, card2: { content: 'دُ' } },
      { card1: { content: 'تِ' }, card2: { content: 'تِ' } },
      { card1: { content: 'ثَ' }, card2: { content: 'ثَ' } },
      { card1: { content: 'ذَ' }, card2: { content: 'ذَ' } },
      { card1: { content: 'طُ' }, card2: { content: 'طُ' } },
    ],
  },
  {
    id: 'l4a-mutaharrika-match-4',
    lessonName: 'التطابق: الحروف المتحركة ٤',
    category: 'الحروف المتحركة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'طِ' }, card2: { content: 'طِ' } },
      { card1: { content: 'عِ' }, card2: { content: 'عِ' } },
      { card1: { content: 'غَ' }, card2: { content: 'غَ' } },
      { card1: { content: 'سَ' }, card2: { content: 'سَ' } },
      { card1: { content: 'شُ' }, card2: { content: 'شُ' } },
    ],
  },
  {
    id: 'l4a-mutaharrika-match-5',
    lessonName: 'التطابق: الحروف المتحركة ٥',
    category: 'الحروف المتحركة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'حُ' }, card2: { content: 'حُ' } },
      { card1: { content: 'نَ' }, card2: { content: 'نَ' } },
      { card1: { content: 'وَ' }, card2: { content: 'وَ' } },
      { card1: { content: 'يِ' }, card2: { content: 'يِ' } },
      { card1: { content: 'مُ' }, card2: { content: 'مُ' } },
    ],
  },

  // ب. التكوين: القاعدة الأساسية (حرف + حركة = حرف متحرك)
  {
    id: 'l4b-mutaharrika-takween',
    lessonName: 'التكوين: الحرف + الحركة',
    category: 'الحروف المتحركة',
    gameType: 'Equation',
    data: [
      { part1: 'ب', part2: 'َ', result: 'بَ' },
      { part1: 'ب', part2: 'ُ', result: 'بُ' },
      { part1: 'ب', part2: 'ِ', result: 'بِ' },
      { part1: 'ت', part2: 'َ', result: 'تَ' },
      { part1: 'ت', part2: 'ُ', result: 'تُ' },
      { part1: 'ت', part2: 'ِ', result: 'تِ' },
      { part1: 'ث', part2: 'َ', result: 'ثَ' },
      { part1: 'ث', part2: 'ُ', result: 'ثُ' },
      { part1: 'ث', part2: 'ِ', result: 'ثِ' },
    ],
  },

  // ج. الاختبار السريع: تمييز صوتي سريع
  {
    id: 'l4c-mutaharrika-quicktest',
    lessonName: 'اختبار سريع: تمييز الحروف المتحركة',
    category: 'الحروف المتحركة',
    gameType: 'QuickTest',
    data: [
      { prompt: { type: 'audio', content: '/media/l4_qt_ba_fatha.mp3' }, answer: { content: 'بَ' } },
      { prompt: { type: 'audio', content: '/media/l4_qt_seen_kasra.mp3' }, answer: { content: 'سِ' } },
      { prompt: { type: 'audio', content: '/media/l4_qt_ha_damma.mp3' }, answer: { content: 'حُ' } },
      { prompt: { type: 'audio', content: '/media/l4_qt_dal_fatha.mp3' }, answer: { content: 'دَ' } },
      { prompt: { type: 'audio', content: '/media/l4_qt_noon_damma.mp3' }, answer: { content: 'نُ' } },
      { prompt: { type: 'audio', content: '/media/l4_qt_ha_fatha.mp3' }, answer: { content: 'هَ' } },
    ],
  },

  // د. ترتيب أحرف الكلمات: كلمات من القرآن
  {
    id: 'l4d-mutaharrika-anagram-1',
    lessonName: 'ترتيب: لَنَبِذَ',
    category: 'الحروف المتحركة',
    gameType: 'Anagram',
    data: [{ word: 'لَنَبِذَ' }],
  },
  {
    id: 'l4d-mutaharrika-anagram-2',
    lessonName: 'ترتيب: حُطِمَتْ',
    category: 'الحروف المتحركة',
    gameType: 'Anagram',
    data: [{ word: 'حُطِمَتْ' }],
  },
  {
    id: 'l4d-mutaharrika-anagram-3',
    lessonName: 'ترتيب: مَلِكَ',
    category: 'الحروف المتحركة',
    gameType: 'Anagram',
    data: [{ word: 'مَلِكَ' }],
  },
  {
    id: 'l4d-mutaharrika-anagram-4',
    lessonName: 'ترتيب: عَقَبَتْ',
    category: 'الحروف المتحركة',
    gameType: 'Anagram',
    data: [{ word: 'عَقَبَتْ' }],
  },
  {
    id: 'l4d-mutaharrika-anagram-5',
    lessonName: 'ترتيب: قُتِلَ',
    category: 'الحروف المتحركة',
    gameType: 'Anagram',
    data: [{ word: 'قُتِلَ' }],
  },
  {
    id: 'l4d-mutaharrika-anagram-6',
    lessonName: 'ترتيب: ثُلِّلَتْ',
    category: 'الحروف المتحركة',
    gameType: 'Anagram',
    data: [{ word: 'ثُلِّلَتْ' }],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم الخامس: الحروف المنونة
  // ═══════════════════════════════════════════════════════════════════════════

  // أ. التطابق: إتقان رؤية الحرف المنون (5 مراحل)
  {
    id: 'l5a-munawwana-match-1',
    lessonName: 'التطابق: الحروف المنونة ١',
    category: 'الحروف المنونة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'دٌ' }, card2: { content: 'دٌ' } },
      { card1: { content: 'تٍ' }, card2: { content: 'تٍ' } },
      { card1: { content: 'نً' }, card2: { content: 'نً' } },
      { card1: { content: 'ذً' }, card2: { content: 'ذً' } },
      { card1: { content: 'طٌ' }, card2: { content: 'طٌ' } },
    ],
  },
  {
    id: 'l5a-munawwana-match-2',
    lessonName: 'التطابق: الحروف المنونة ٢',
    category: 'الحروف المنونة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'وً' }, card2: { content: 'وً' } },
      { card1: { content: 'هٌ' }, card2: { content: 'هٌ' } },
      { card1: { content: 'يٍ' }, card2: { content: 'يٍ' } },
      { card1: { content: 'مٌ' }, card2: { content: 'مٌ' } },
      { card1: { content: 'ثً' }, card2: { content: 'ثً' } },
    ],
  },
  {
    id: 'l5a-munawwana-match-3',
    lessonName: 'التطابق: الحروف المنونة ٣',
    category: 'الحروف المنونة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'غً' }, card2: { content: 'غً' } },
      { card1: { content: 'عٍ' }, card2: { content: 'عٍ' } },
      { card1: { content: 'شٌ' }, card2: { content: 'شٌ' } },
      { card1: { content: 'سً' }, card2: { content: 'سً' } },
      { card1: { content: 'ضٍ' }, card2: { content: 'ضٍ' } },
    ],
  },
  {
    id: 'l5a-munawwana-match-4',
    lessonName: 'التطابق: الحروف المنونة ٤',
    category: 'الحروف المنونة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'بٍ' }, card2: { content: 'بٍ' } },
      { card1: { content: 'جٌ' }, card2: { content: 'جٌ' } },
      { card1: { content: 'رً' }, card2: { content: 'رً' } },
      { card1: { content: 'صٌ' }, card2: { content: 'صٌ' } },
      { card1: { content: 'ظً' }, card2: { content: 'ظً' } },
    ],
  },
  {
    id: 'l5a-munawwana-match-5',
    lessonName: 'التطابق: الحروف المنونة ٥',
    category: 'الحروف المنونة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'قً' }, card2: { content: 'قً' } },
      { card1: { content: 'فٍ' }, card2: { content: 'فٍ' } },
      { card1: { content: 'كٌ' }, card2: { content: 'كٌ' } },
      { card1: { content: 'لً' }, card2: { content: 'لً' } },
      { card1: { content: 'ذً' }, card2: { content: 'ذً' } },
    ],
  },

  // ب. ترتيب أحرف كلمات منونة من القرآن
  {
    id: 'l5b-munawwana-anagram-1',
    lessonName: 'ترتيب: عَلَقًا',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ word: 'عَلَقًا' }],
  },
  {
    id: 'l5b-munawwana-anagram-2',
    lessonName: 'ترتيب: قَسَمًا',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ word: 'قَسَمًا' }],
  },
  {
    id: 'l5b-munawwana-anagram-3',
    lessonName: 'ترتيب: لَبَدًا',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ word: 'لَبَدًا' }],
  },
  {
    id: 'l5b-munawwana-anagram-4',
    lessonName: 'ترتيب: شَعَبًا',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ word: 'شَعَبًا' }],
  },
  {
    id: 'l5b-munawwana-anagram-5',
    lessonName: 'ترتيب: غُبْرَةً',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ word: 'غُبْرَةً' }],
  },
  {
    id: 'l5b-munawwana-anagram-6',
    lessonName: 'ترتيب: كَفُؤًا',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ word: 'كَفُؤًا' }],
  },
  {
    id: 'l5b-munawwana-anagram-7',
    lessonName: 'ترتيب: طَبَقًا',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ word: 'طَبَقًا' }],
  },
  {
    id: 'l5b-munawwana-anagram-8',
    lessonName: 'ترتيب: كَذِبًا',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ word: 'كَذِبًا' }],
  },

  // ج. فرز المجموعات: تصنيف التنوين
  {
    id: 'l5c-munawwana-fara-1',
    lessonName: 'فرز التنوين ١',
    category: 'الحروف المنونة',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'فتحتان',
        items: [
          { content: 'غً' }, { content: 'سً' },
          { content: 'ذً' }, { content: 'ثً' },
        ],
      },
      {
        name: 'كسرتان',
        items: [
          { content: 'عٍ' }, { content: 'ضٍ' },
          { content: 'زٍ' }, { content: 'تٍ' },
        ],
      },
      {
        name: 'ضمتان',
        items: [
          { content: 'شٌ' }, { content: 'صٌ' }, { content: 'طٌ' },
        ],
      },
    ],
  },
  {
    id: 'l5c-munawwana-fara-2',
    lessonName: 'فرز التنوين ٢',
    category: 'الحروف المنونة',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'فتحتان',
        items: [
          { content: 'يٍ' }, { content: 'نً' }, { content: 'قً' },
          { content: 'وً' }, { content: 'لً' }, { content: 'ظً' },
        ],
      },
      {
        name: 'كسرتان',
        items: [
          { content: 'هٌ' }, { content: 'رٍ' },
          { content: 'بٍ' }, { content: 'فٍ' },
        ],
      },
      {
        name: 'ضمتان',
        items: [
          { content: 'مٌ' }, { content: 'جٌ' },
          { content: 'كٌ' }, { content: 'ءٌ' },
        ],
      },
    ],
  },

  // د. الاختبار السريع: تمييز التنوين
  {
    id: 'l5d-munawwana-quicktest',
    lessonName: 'اختبار سريع: تمييز التنوين',
    category: 'الحروف المنونة',
    gameType: 'QuickTest',
    data: [
      { prompt: { type: 'audio', content: '/media/l5_qt_dhal_fathatain.mp3' }, answer: { content: 'ذً' } },
      { prompt: { type: 'audio', content: '/media/l5_qt_dhad_dammatain.mp3' }, answer: { content: 'ضٌ' } },
      { prompt: { type: 'audio', content: '/media/l5_qt_waw_kasratain.mp3' }, answer: { content: 'وٍ' } },
      { prompt: { type: 'audio', content: '/media/l5_qt_sheen_dammatain.mp3' }, answer: { content: 'شٌ' } },
      { prompt: { type: 'audio', content: '/media/l5_qt_tha_fathatain.mp3' }, answer: { content: 'ظً' } },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم السادس: الحروف الصغيرة
  // ═══════════════════════════════════════════════════════════════════════════

  // أ. التطابق: إتقان رؤية الحرف + الحرف الصغير (3 مراحل)
  {
    id: 'l6a-sagheera-match-1',
    lessonName: 'التطابق: الحروف الصغيرة ١',
    category: 'الحروف الصغيرة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'نُۥ' }, card2: { content: 'نُۥ' } },
      { card1: { content: 'وَٰ' }, card2: { content: 'وَٰ' } },
      { card1: { content: 'لِۦ' }, card2: { content: 'لِۦ' } },
      { card1: { content: 'كُۥ' }, card2: { content: 'كُۥ' } },
      { card1: { content: 'فَٰ' }, card2: { content: 'فَٰ' } },
    ],
  },
  {
    id: 'l6a-sagheera-match-2',
    lessonName: 'التطابق: الحروف الصغيرة ٢',
    category: 'الحروف الصغيرة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'ضَٰ' }, card2: { content: 'ضَٰ' } },
      { card1: { content: 'ءِۦ' }, card2: { content: 'ءِۦ' } },
      { card1: { content: 'يُۥ' }, card2: { content: 'يُۥ' } },
      { card1: { content: 'مَٰ' }, card2: { content: 'مَٰ' } },
      { card1: { content: 'صِۦ' }, card2: { content: 'صِۦ' } },
      { card1: { content: 'غَٰ' }, card2: { content: 'غَٰ' } },
    ],
  },
  {
    id: 'l6a-sagheera-match-3',
    lessonName: 'التطابق: الحروف الصغيرة ٣',
    category: 'الحروف الصغيرة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'رُۥ' }, card2: { content: 'رُۥ' } },
      { card1: { content: 'خِۦ' }, card2: { content: 'خِۦ' } },
      { card1: { content: 'ذُۥ' }, card2: { content: 'ذُۥ' } },
      { card1: { content: 'ثَٰ' }, card2: { content: 'ثَٰ' } },
      { card1: { content: 'حَٰ' }, card2: { content: 'حَٰ' } },
      { card1: { content: 'سُۥ' }, card2: { content: 'سُۥ' } },
    ],
  },

  // ب. تحليل كلمات قرآنية تحتوي حروفاً صغيرة
  {
    id: 'l6b-sagheera-anagram-1',
    lessonName: 'تحليل: نَازِعَاتٍ',
    category: 'الحروف الصغيرة',
    gameType: 'Anagram',
    data: [{ word: 'نَازِعَاتٍ' }],
  },
  {
    id: 'l6b-sagheera-anagram-2',
    lessonName: 'تحليل: كَاذِبَاتٍ',
    category: 'الحروف الصغيرة',
    gameType: 'Anagram',
    data: [{ word: 'كَاذِبَاتٍ' }],
  },
  {
    id: 'l6b-sagheera-anagram-3',
    lessonName: 'تحليل: وَاحِدَةٍ',
    category: 'الحروف الصغيرة',
    gameType: 'Anagram',
    data: [{ word: 'وَاحِدَةٍ' }],
  },
  {
    id: 'l6b-sagheera-anagram-4',
    lessonName: 'تحليل: جَعَلَهُۥ',
    category: 'الحروف الصغيرة',
    gameType: 'Anagram',
    data: [{ word: 'جَعَلَهُۥ' }],
  },
  {
    id: 'l6b-sagheera-anagram-5',
    lessonName: 'تحليل: رَسَالَاتِهِۦ',
    category: 'الحروف الصغيرة',
    gameType: 'Anagram',
    data: [{ word: 'رَسَالَاتِهِۦ' }],
  },
  {
    id: 'l6b-sagheera-anagram-6',
    lessonName: 'تحليل: سَنُسْمِعُهُۥ',
    category: 'الحروف الصغيرة',
    gameType: 'Anagram',
    data: [{ word: 'سَنُسْمِعُهُۥ' }],
  },

  // ج. الاختبار السريع: تمييز الحروف الصغيرة
  {
    id: 'l6c-sagheera-quicktest',
    lessonName: 'اختبار سريع: الحروف الصغيرة',
    category: 'الحروف الصغيرة',
    gameType: 'QuickTest',
    data: [
      { prompt: { type: 'audio', content: '/media/l6_qt_seen_kasra_yaa_small.mp3' }, answer: { content: 'سِۦ' } },
      { prompt: { type: 'audio', content: '/media/l6_qt_ha_damma_waw_small.mp3' }, answer: { content: 'هُۥ' } },
      { prompt: { type: 'audio', content: '/media/l6_qt_ain_fatha_alif_small.mp3' }, answer: { content: 'عَٰ' } },
      { prompt: { type: 'audio', content: '/media/l6_qt_ya_fatha_alif_small.mp3' }, answer: { content: 'يَٰ' } },
      { prompt: { type: 'audio', content: '/media/l6_qt_waw_kasra_yaa_small.mp3' }, answer: { content: 'وِۦ' } },
      { prompt: { type: 'audio', content: '/media/l6_qt_ra_damma_waw_small.mp3' }, answer: { content: 'رُۥ' } },
    ],
  },

  // د. التكوين: الحرف + الحرف الصغير = الناتج
  {
    id: 'l6d-sagheera-takween',
    lessonName: 'التكوين: الحرف + الحرف الصغير',
    category: 'الحروف الصغيرة',
    gameType: 'Equation',
    data: [
      { part1: 'تَ', part2: 'ٰ', result: 'تَٰ' },
      { part1: 'بُ', part2: 'ۥ', result: 'بُۥ' },
      { part1: 'ثِ', part2: 'ۦ', result: 'ثِۦ' },
      { part1: 'فَ', part2: 'ٰ', result: 'فَٰ' },
      { part1: 'نُ', part2: 'ۥ', result: 'نُۥ' },
      { part1: 'لِ', part2: 'ۦ', result: 'لِۦ' },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم السابع: الحروف المدية
  // ═══════════════════════════════════════════════════════════════════════════

  // أ. التطابق: إتقان رؤية الحرف المدي (2 مراحل)
  {
    id: 'l7a-maddiya-match-1',
    lessonName: 'التطابق: الحروف المدية ١',
    category: 'الحروف المدية',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'مَا' }, card2: { content: 'مَا' } },
      { card1: { content: 'مُو' }, card2: { content: 'مُو' } },
      { card1: { content: 'حِي' }, card2: { content: 'حِي' } },
      { card1: { content: 'صَا' }, card2: { content: 'صَا' } },
      { card1: { content: 'رُو' }, card2: { content: 'رُو' } },
      { card1: { content: 'دِي' }, card2: { content: 'دِي' } },
    ],
  },
  {
    id: 'l7a-maddiya-match-2',
    lessonName: 'التطابق: الحروف المدية ٢',
    category: 'الحروف المدية',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'زُو' }, card2: { content: 'زُو' } },
      { card1: { content: 'سِي' }, card2: { content: 'سِي' } },
      { card1: { content: 'ظِي' }, card2: { content: 'ظِي' } },
      { card1: { content: 'ذَا' }, card2: { content: 'ذَا' } },
      { card1: { content: 'عُو' }, card2: { content: 'عُو' } },
      { card1: { content: 'جَا' }, card2: { content: 'جَا' } },
    ],
  },

  // ب. فرز المجموعات: صوت طويل vs صوت قصير
  {
    id: 'l7b-maddiya-fara',
    lessonName: 'فرز: الصوت الطويل والقصير',
    category: 'الحروف المدية',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'صوت طويل',
        items: [
          { content: 'هَا' }, { content: 'ءَا' }, { content: 'ثُو' },
          { content: 'لُو' }, { content: 'يِي' }, { content: 'مِي' },
          { content: 'غَا' }, { content: 'قِي' }, { content: 'وُو' },
          { content: 'ءُو' }, { content: 'خَا' }, { content: 'كِي' },
          { content: 'بُو' },
        ],
      },
      {
        name: 'صوت قصير',
        items: [
          { content: 'تُ' }, { content: 'كَ' }, { content: 'لِ' },
          { content: 'مَ' }, { content: 'جُ' }, { content: 'قِ' },
          { content: 'عُ' }, { content: 'هَ' }, { content: 'ءَ' },
          { content: 'مِ' }, { content: 'ثَ' }, { content: 'لُ' },
          { content: 'نُ' }, { content: 'يُ' },
        ],
      },
    ],
  },

  // ج. ترتيب كلمات مدية من القرآن
  {
    id: 'l7c-maddiya-anagram-1',
    lessonName: 'ترتيب: كلمات مدية ١',
    category: 'الحروف المدية',
    gameType: 'Anagram',
    data: [
      { word: 'هَاوِيَةٍ' },
      { word: 'قَاسِطًا' },
      { word: 'رَاضِيَةً' },
      { word: 'أَعُوذُ' },
      { word: 'سَهْوًا' },
      { word: 'رَضُوا' },
      { word: 'سَبَاةٍ' },
    ],
  },
  {
    id: 'l7c-maddiya-anagram-2',
    lessonName: 'ترتيب: كلمات مدية ٢',
    category: 'الحروف المدية',
    gameType: 'Anagram',
    data: [
      { word: 'وُجُوهٍ' },
      { word: 'أُوتُوا' },
      { word: 'جُوعٍ' },
      { word: 'أَكِيدُ' },
      { word: 'أَفِيمٍ' },
      { word: 'بَصِيرًا' },
      { word: 'لَكِنُودٍ' },
      { word: 'ثُبُورًا' },
    ],
  },

  // د. الاختبار السريع: تمييز المد
  {
    id: 'l7d-maddiya-quicktest',
    lessonName: 'اختبار سريع: تمييز المد',
    category: 'الحروف المدية',
    gameType: 'QuickTest',
    data: [
      { prompt: { type: 'audio', content: '/media/l7_qt_ta_damma_waw_madd.mp3' }, answer: { content: 'طُو' } },
      { prompt: { type: 'audio', content: '/media/l7_qt_seen_fatha_alif_madd.mp3' }, answer: { content: 'سَا' } },
      { prompt: { type: 'audio', content: '/media/l7_qt_ain_kasra_yaa_madd.mp3' }, answer: { content: 'عِي' } },
      { prompt: { type: 'audio', content: '/media/l7_qt_kha_damma_waw_madd.mp3' }, answer: { content: 'خُو' } },
      { prompt: { type: 'audio', content: '/media/l7_qt_lam_fatha_alif_madd.mp3' }, answer: { content: 'لَا' } },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم الثامن: الحروف غير المكتملة البيانات
  // ═══════════════════════════════════════════════════════════════════════════
  // البيانات التفصيلية لهذا القسم غير متوفرة حالياً — يُترك جاهزاً للإضافة
  {
    id: 'l8-placeholder',
    lessonName: 'قيد الإعداد',
    category: 'الحروف غير المكتملة البيانات',
    gameType: 'Ordering',
    data: [{ content: 'سيتم إضافة المحتوى لاحقاً' }],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم التاسع: الحروف الساكنة
  // ═══════════════════════════════════════════════════════════════════════════

  // أ. التطابق: إتقان رؤية الحرف الساكن (3 مراحل)
  {
    id: 'l9a-sakina-match-1',
    lessonName: 'التطابق: الحروف الساكنة ١',
    category: 'الحروف الساكنة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'أُشْ' }, card2: { content: 'أُشْ' } },
      { card1: { content: 'إِسْ' }, card2: { content: 'إِسْ' } },
      { card1: { content: 'أَعْ' }, card2: { content: 'أَعْ' } },
      { card1: { content: 'يُبْ' }, card2: { content: 'يُبْ' } },
      { card1: { content: 'يَدْ' }, card2: { content: 'يَدْ' } },
    ],
  },
  {
    id: 'l9a-sakina-match-2',
    lessonName: 'التطابق: الحروف الساكنة ٢',
    category: 'الحروف الساكنة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'زَجْ' }, card2: { content: 'زَجْ' } },
      { card1: { content: 'يَتْ' }, card2: { content: 'يَتْ' } },
      { card1: { content: 'فَرْ' }, card2: { content: 'فَرْ' } },
      { card1: { content: 'إِهْ' }, card2: { content: 'إِهْ' } },
      { card1: { content: 'أَنْ' }, card2: { content: 'أَنْ' } },
      { card1: { content: 'دَمْ' }, card2: { content: 'دَمْ' } },
    ],
  },
  {
    id: 'l9a-sakina-match-3',
    lessonName: 'التطابق: الحروف الساكنة ٣',
    category: 'الحروف الساكنة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'طَعْ' }, card2: { content: 'طَعْ' } },
      { card1: { content: 'ذِكْ' }, card2: { content: 'ذِكْ' } },
      { card1: { content: 'مُؤْ' }, card2: { content: 'مُؤْ' } },
      { card1: { content: 'لَغْ' }, card2: { content: 'لَغْ' } },
      { card1: { content: 'بَطْ' }, card2: { content: 'بَطْ' } },
      { card1: { content: 'يَسْ' }, card2: { content: 'يَسْ' } },
    ],
  },

  // ب. تحليل كلمات ساكنة من القرآن
  {
    id: 'l9b-sakina-anagram-1',
    lessonName: 'تحليل: كلمات ساكنة ١',
    category: 'الحروف الساكنة',
    gameType: 'Anagram',
    data: [
      { word: 'شَهْرٍ' },
      { word: 'بَطْشٍ' },
      { word: 'أَشْتَاتًا' },
      { word: 'فَصْلٍ' },
      { word: 'نَعْبُدُ' },
    ],
  },
  {
    id: 'l9b-sakina-anagram-2',
    lessonName: 'تحليل: كلمات ساكنة ٢',
    category: 'الحروف الساكنة',
    gameType: 'Anagram',
    data: [
      { word: 'نَفْسٍ' },
      { word: 'اقْرَأْ' },
      { word: 'زَجْرَةٍ' },
      { word: 'قَضْبٍ' },
      { word: 'مَحْفُوظٍ' },
    ],
  },

  // ج. الاختبار السريع: تمييز السكون
  {
    id: 'l9c-sakina-quicktest',
    lessonName: 'اختبار سريع: تمييز السكون',
    category: 'الحروف الساكنة',
    gameType: 'QuickTest',
    data: [
      { prompt: { type: 'audio', content: '/media/l9_qt_alif_fatha_ba_sakin.mp3' }, answer: { content: 'أَبْ' } },
      { prompt: { type: 'audio', content: '/media/l9_qt_alif_kasra_zay_sakin.mp3' }, answer: { content: 'إِزْ' } },
      { prompt: { type: 'audio', content: '/media/l9_qt_alif_damma_sad_sakin.mp3' }, answer: { content: 'أُصْ' } },
      { prompt: { type: 'audio', content: '/media/l9_qt_alif_kasra_jeem_sakin.mp3' }, answer: { content: 'إِجْ' } },
      { prompt: { type: 'audio', content: '/media/l9_qt_alif_fatha_kaf_sakin.mp3' }, answer: { content: 'أَكْ' } },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // القسم العاشر: الحروف المشددة
  // ═══════════════════════════════════════════════════════════════════════════

  // أ. التكوين: القاعدة الذهبية للشدة
  // (حرف ساكن + نفسه متحرك = مشدد)
  {
    id: 'l10a-mushaddada-takween',
    lessonName: 'التكوين: قاعدة الشدة',
    category: 'الحروف المشددة',
    gameType: 'Equation',
    data: [
      { part1: 'أَبْ', part2: 'بَ', result: 'أَبَّ' },
      { part1: 'أُلْ', part2: 'لَ', result: 'أُلَّ' },
      { part1: 'إِفْ', part2: 'فَ', result: 'إِفَّ' },
      { part1: 'أُنْ', part2: 'نَ', result: 'أُنَّ' },
      { part1: 'أَيْ', part2: 'يَ', result: 'أَيَّ' },
      { part1: 'رَبْ', part2: 'بَ', result: 'رَبَّ' },
      { part1: 'صَدْ', part2: 'دَ', result: 'صَدَّ' },
      { part1: 'قُوْ', part2: 'وَ', result: 'قُوَّ' },
    ],
  },

  // ب. الاختبار السريع: تمييز الشدة
  {
    id: 'l10b-mushaddada-quicktest',
    lessonName: 'اختبار سريع: تمييز الشدة',
    category: 'الحروف المشددة',
    gameType: 'QuickTest',
    data: [
      { prompt: { type: 'audio', content: '/media/l10_qt_alif_kasra_sheen_shadda_fatha.mp3' }, answer: { content: 'إِشَّ' } },
      { prompt: { type: 'audio', content: '/media/l10_qt_alif_fatha_meem_shadda_fatha.mp3' }, answer: { content: 'أَمَّ' } },
      { prompt: { type: 'audio', content: '/media/l10_qt_alif_damma_ya_shadda_fatha.mp3' }, answer: { content: 'أُيَّ' } },
    ],
  },

  // ج. ترتيب كلمات مشددة من القرآن
  {
    id: 'l10c-mushaddada-anagram-1',
    lessonName: 'ترتيب: كلمات مشددة ١',
    category: 'الحروف المشددة',
    gameType: 'Anagram',
    data: [
      { word: 'سَعَّرَتْ' },
      { word: 'تَنَزَّلْ' },
      { word: 'رَبَّكَ' },
      { word: 'صَدَّقَ' },
      { word: 'قُوَّةٍ' },
      { word: 'يَظُنُّ' },
    ],
  },
  {
    id: 'l10c-mushaddada-anagram-2',
    lessonName: 'ترتيب: كلمات مشددة ٢',
    category: 'الحروف المشددة',
    gameType: 'Anagram',
    data: [
      { word: 'تَنَفَّسْ' },
      { word: 'عَلِمَ' },
      { word: 'وَتُحِبُّونَ' },
      { word: 'يَحُضَّ' },
      { word: 'سَجَّرَتْ' },
    ],
  },
]

export const lessons = normalizeLessons(rawLessons)
