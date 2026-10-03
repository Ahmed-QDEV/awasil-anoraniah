import { normalizeLessons } from '../utils/gameData.js'

// ============================================================================
// منهج القاعدة النورانية — النسخة التعليمية المُحكَّمة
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

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم الأول: الحروف الهجائية المفردة
  // ═════════════════════════════════════════════════════════════════════════════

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
  {
    id: 'l1c-mufrada-order-1',
    lessonName: 'ترتيب الحروف: من ألف إلى ثا',
    category: 'الحروف الهجائية المفردة',
    gameType: 'Ordering',
    data: [
      { content: 'ا' }, { content: 'ب' }, { content: 'ت' }, { content: 'ث' },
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
    id: 'l1c-mufrada-order-3',
    lessonName: 'ترتيب الحروف: من را إلى ضاد',
    category: 'الحروف الهجائية المفردة',
    gameType: 'Ordering',
    data: [
      { content: 'ر' }, { content: 'ز' }, { content: 'س' },
      { content: 'ش' }, { content: 'ص' }, { content: 'ض' },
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
    id: 'l1c-mufrada-order-4',
    lessonName: 'ترتيب الحروف: من طا إلى قاف',
    category: 'الحروف الهجائية المفردة',
    gameType: 'Ordering',
    data: [
      { content: 'ط' }, { content: 'ظ' }, { content: 'ع' },
      { content: 'غ' }, { content: 'ف' }, { content: 'ق' },
    ],
  },
  {
    id: 'l1a-mufrada-match-5',
    lessonName: 'التطابق: ها، واو، يا، همزة',
    category: 'الحروف الهجائية المفردة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'ها' }, card2: { content: 'ه' } },
      { card1: { content: 'واو' }, card2: { content: 'و' } },
      { card1: { content: 'يا' }, card2: { content: 'ي' } },
      { card1: { content: 'همزة' }, card2: { content: 'ء' } },
    ],
  },
  {
    id: 'l1c-mufrada-order-5',
    lessonName: 'ترتيب الحروف: من كاف إلى يا',
    category: 'الحروف الهجائية المفردة',
    gameType: 'Ordering',
    data: [
      { content: 'ك' }, { content: 'ل' }, { content: 'م' },
      { content: 'ن' }, { content: 'ه' }, { content: 'و' }, { content: 'ي' },
    ],
  },

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم الثاني: الحروف الهجائية المركبة
  // ═════════════════════════════════════════════════════════════════════════════

  {
    id: 'l2a-murakkaba-findmatch',
    lessonName: 'العثور على التطابق: الحروف المركبة',
    category: 'الحروف الهجائية المركبة',
    gameType: 'FindMatch',
    data: [
      {
        prompt: { type: 'audio', content: '/media/l2_yathnoon.mp3' },
        answer: { content: 'يثن' },
        wrongOptions: [{ content: 'بثن' }, { content: 'يسن' }, { content: 'يثم' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l2_bakhta.opus' },
        answer: { content: 'بخت' },
        wrongOptions: [{ content: 'يخت' }, { content: 'بحت' }, { content: 'بخث' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l2_noon_qaf_ra.opus' },
        answer: { content: 'نقر' },
        wrongOptions: [{ content: 'نكر' }, { content: 'نقز' }, { content: 'مقر' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l2_ta_fa_dhal.mp3' },
        answer: { content: 'تفذ' },
        wrongOptions: [{ content: 'ثفذ' }, { content: 'تفد' }, { content: 'تقذ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l2_tha_ta.mp3' },
        answer: { content: 'ثط' },
        wrongOptions: [{ content: 'سط' }, { content: 'ثض' }, { content: 'تط' }],
      },
    ],
  },
  {
    id: 'l2b-murakkaba-anagram-merged',
    lessonName: 'تهجئة: أسماء الحروف المركبة',
    category: 'الحروف الهجائية المركبة',
    gameType: 'Anagram',
    data: [
      { blocks: ['با', 'نون', 'لام'], image: '/media/image/1.jpg' },
      { blocks: ['تا', 'يا', 'نون'], image: '/media/image/2.jpg' },
      { blocks: ['يا', 'ها', 'با'], image: '/media/image/3.jpg' },
      { blocks: ['با', 'كاف', 'تا'], image: '/media/image/4.jpg' },
    ],
  },

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم الثالث: الحروف المقطعة
  // ═════════════════════════════════════════════════════════════════════════════

  {
    id: 'l3a-muqattaa-findmatch',
    lessonName: 'العثور على المطابق: الحروف المقطعة',
    category: 'الحروف المقطعة',
    gameType: 'FindMatch',
    data: [
      {
        prompt: { type: 'audio', content: '/media/l3_tasm.opus' },
        answer: { content: 'طسٓمٓ' },
        wrongOptions: [{ content: 'طه' }, { content: 'يسٓ' }, { content: 'كٓهيعٓصٓ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l3_alif_lam_mim_ra.opus' },
        answer: { content: 'ٓالٓم' },
        wrongOptions: [{ content: 'الٓمٓر' }, { content: 'الٓمٓصٓ' }, { content: 'طسٓمٓ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l3_ha_mim.opus' },
        answer: { content: 'ٓحم' },
        wrongOptions: [{ content: 'عٓسٓقٓ' }, { content: 'يسٓ' }, { content: 'صٓ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l3_qaf_fatha.opus' },
        answer: { content: 'ٓق' },
        wrongOptions: [{ content: 'ٓن' }, { content: 'صٓ' }, { content: 'طه' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l3_alif_lam_ra.opus' },
        answer: { content: 'الٓر' },
        wrongOptions: [{ content: 'ٓالٓم' }, { content: 'الٓمٓر' }, { content: 'كٓهيعٓصٓ' }],
      },
    ],
  },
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

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم الرابع: الحروف المتحركة
  // ═════════════════════════════════════════════════════════════════════════════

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
    id: 'l4b-mutaharrika-takween-verbal',
    lessonName: 'التكوين: الحرف + الحركة (لفظي)',
    category: 'الحروف المتحركة',
    gameType: 'Equation',
    data: [
      { part1: 'با', part2: 'فتحة', result: 'بَ' },
      { part1: 'با', part2: 'ضمة', result: 'بُ' },
      { part1: 'با', part2: 'كسرة', result: 'بِ' },
      { part1: 'تا', part2: 'فتحة', result: 'تَ' },
      { part1: 'تا', part2: 'ضمة', result: 'تُ' },
      { part1: 'تا', part2: 'كسرة', result: 'تِ' },
      { part1: 'ثا', part2: 'فتحة', result: 'ثَ' },
      { part1: 'ثا', part2: 'ضمة', result: 'ثُ' },
      { part1: 'ثا', part2: 'كسرة', result: 'ثِ' },
    ],
  },
  {
    id: 'l4d-mutaharrika-anagram-merged',
    lessonName: 'تهجئة: كلمات من القرآن',
    category: 'الحروف المتحركة',
    gameType: 'Anagram',
    data: [
      { blocks: ['لَ', 'نُ', 'بِ', 'ذَ'], image: '/media/image/5.jpg' },
      { blocks: ['حُ', 'طَ', 'مَ', 'ةِ'], image: '/media/image/6.jpg' },
      { blocks: ['مَ', 'لِ', 'كِ'], image: '/media/image/7.jpg' },
      { blocks: ['عَ', 'قَ', 'بَ', 'ةُ'], image: '/media/image/8.jpg' },
      { blocks: ['قُ', 'تِ', 'لَ'], image: '/media/image/9.jpg' },
      { blocks: ['ثُ', 'لُ', 'ثَ', 'يِ'], image: '/media/image/10.jpg' },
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
    id: 'l4b-mutaharrika-takween-written',
    lessonName: 'التكوين: الحرف + الحركة (رسمي)',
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
  {
    id: 'l4c-mutaharrika-quicktest',
    lessonName: 'اختبار سريع: تمييز الحروف المتحركة',
    category: 'الحروف المتحركة',
    gameType: 'QuickTest',
    data: [
      {
        prompt: { type: 'audio', content: '/media/l4_qt_ba_fatha.opus' },
        answer: { content: 'بَ' },
        wrongOptions: [{ content: 'بُ' }, { content: 'بِ' }, { content: 'تَ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l4_qt_seen_kasra.opus' },
        answer: { content: 'سِ' },
        wrongOptions: [{ content: 'سَ' }, { content: 'سُ' }, { content: 'شِ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l4_qt_ha_damma.opus' },
        answer: { content: 'حُ' },
        wrongOptions: [{ content: 'حَ' }, { content: 'حِ' }, { content: 'خُ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l4_qt_dal_fatha.mp3' },
        answer: { content: 'دَ' },
        wrongOptions: [{ content: 'دُ' }, { content: 'دِ' }, { content: 'ذَ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l4_qt_noon_damma.mp3' },
        answer: { content: 'نُ' },
        wrongOptions: [{ content: 'نَ' }, { content: 'نِ' }, { content: 'مُ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l4_qt_ha_fatha.opus' },
        answer: { content: 'هَ' },
        wrongOptions: [{ content: 'هُ' }, { content: 'هِ' }, { content: 'حَ' }],
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم الخامس: الحروف المنونة
  // ═════════════════════════════════════════════════════════════════════════════

  {
    id: 'l5a-munawwana-match-1',
    lessonName: 'التطابق: الحروف المنونة ١',
    category: 'الحروف المنونة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'دٌ' }, card2: { content: 'دٌ' } },
      { card1: { content: 'تٍ' }, card2: { content: 'تٍ' } },
      { card1: { content: 'نًا' }, card2: { content: 'نًا' } },
      { card1: { content: 'ذًا' }, card2: { content: 'ذًا' } },
      { card1: { content: 'طٌ' }, card2: { content: 'طٌ' } },
    ],
  },
  {
    id: 'l5b-munawwana-anagram-1',
    lessonName: 'ترتيب:أحرف كلمات منونة من القرآن 1',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ blocks: ['عَ', 'لَ', 'قٍ'], image: '/media/image/11.jpg' }, { blocks: ['قَ', 'سَ', 'مٌ'], image: '/media/image/12.jpg' }, { blocks: ['لُ', 'بَ', 'دً', 'ا'], image: '/media/image/13.jpg' }, { blocks: ['شُ', 'عَ', 'بٍ'], image: '/media/image/14.jpg' }],
  },
  {
    id: 'l5c-munawwana-fara-1',
    lessonName: 'فرز التنوين ١',
    category: 'الحروف المنونة',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'فتحتين',
        items: [
          { content: 'غًا' }, { content: 'سًا' },
          { content: 'ذًا' }, { content: 'ثًا' },
        ],
      },
      {
        name: 'كسرتين',
        items: [
          { content: 'عٍ' }, { content: 'ضٍ' },
          { content: 'زٍ' }, { content: 'تٍ' },
        ],
      },
      {
        name: 'ضمتين',
        items: [
          { content: 'شٌ' }, { content: 'صٌ' }, { content: 'طٌ' },
        ],
      },
    ],
  },
  {
    id: 'l5e-munawwana-takween',
    lessonName: 'تهجئة الحروف المنونة',
    category: 'الحروف المنونة',
    gameType: 'Equation',
    data: [
      { part1: 'بَـ', part2: 'نْ', result: 'بًا' },
      { part1: 'سِـ', part2: 'نْ', result: 'سٍ' },
      { part1: 'نُـ', part2: 'نْ', result: 'نٌ' },
      { part1: 'طَ', part2: 'نْ', result: 'طًا' },
      { part1: 'فِـ', part2: 'نْ', result: 'فٍ' },
      { part1: 'وَ', part2: 'نْ', result: 'وًا' },
      { part1: 'قُـ', part2: 'نْ', result: 'قٌ' },
    ],
  },
  {
    id: 'l5a-munawwana-match-2',
    lessonName: 'التطابق: الحروف المنونة ٢',
    category: 'الحروف المنونة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'وًا' }, card2: { content: 'وًا' } },
      { card1: { content: 'هٌ' }, card2: { content: 'هٌ' } },
      { card1: { content: 'يٍ' }, card2: { content: 'يٍ' } },
      { card1: { content: 'مٌ' }, card2: { content: 'مٌ' } },
      { card1: { content: 'ثًا' }, card2: { content: 'ثًا' } },
    ],
  },
  {
    id: 'l5b-munawwana-anagram-2',
    lessonName: 'ترتيب:أحرف كلمات منونة من القرآن 2',
    category: 'الحروف المنونة',
    gameType: 'Anagram',
    data: [{ blocks: ['طَ', 'بَ', 'قً', 'ا'], image: '/media/image/15.jpg' }, { blocks: ['كُ', 'فُ', 'وً', 'ا'], image: '/media/image/16.jpg' }, { blocks: ['كَ', 'ذِ', 'بً', 'ا'], image: '/media/image/17.jpg' }, { blocks: ['غَ', 'بَ', 'رَ', 'ةٌ'], image: '/media/image/18.jpg' }],
  },
  {
    id: 'l5c-munawwana-fara-2',
    lessonName: 'فرز التنوين ٢',
    category: 'الحروف المنونة',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'فتحتين',
        items: [
          { content: 'نًا' }, { content: 'قًا' },
          { content: 'وًا' }, { content: 'لًا' }, { content: 'ظًا' },
        ],
      },
      {
        name: 'كسرتين',
        items: [
          { content: 'رٍ' },
          { content: 'بٍ' }, { content: 'فٍ' },
        ],
      },
      {
        name: 'ضمتين',
        items: [
          { content: 'مٌ' }, { content: 'جٌ' },
          { content: 'كٌ' }, { content: 'ءٌ' },
        ],
      },
    ],
  },
  {
    id: 'l5a-munawwana-match-3',
    lessonName: 'التطابق: الحروف المنونة ٣',
    category: 'الحروف المنونة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'غًا' }, card2: { content: 'غًا' } },
      { card1: { content: 'عٍ' }, card2: { content: 'عٍ' } },
      { card1: { content: 'شٌ' }, card2: { content: 'شٌ' } },
      { card1: { content: 'سًا' }, card2: { content: 'سًا' } },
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
      { card1: { content: 'رًا' }, card2: { content: 'رًا' } },
      { card1: { content: 'صٌ' }, card2: { content: 'صٌ' } },
      { card1: { content: 'ظًا' }, card2: { content: 'ظًا' } },
    ],
  },
  {
    id: 'l5a-munawwana-match-5',
    lessonName: 'التطابق: الحروف المنونة ٥',
    category: 'الحروف المنونة',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'قًا' }, card2: { content: 'قًا' } },
      { card1: { content: 'فٍ' }, card2: { content: 'فٍ' } },
      { card1: { content: 'كٌ' }, card2: { content: 'كٌ' } },
      { card1: { content: 'لًا' }, card2: { content: 'لًا' } },
      { card1: { content: 'ذًا' }, card2: { content: 'ذًا' } },
    ],
  },
  {
    id: 'l5d-munawwana-quicktest',
    lessonName: 'اختبار سريع: تمييز التنوين',
    category: 'الحروف المنونة',
    gameType: 'QuickTest',
    data: [
      {
        prompt: { type: 'audio', content: '/media/l5_qt_dhal_fathatain.opus' },
        answer: { content: 'دًا' },
        wrongOptions: [{ content: 'ذًا' }, { content: 'دٌ' }, { content: 'ثًا' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l5_qt_dhad_dammatain.opus' },
        answer: { content: 'ضٌ' },
        wrongOptions: [{ content: 'ضًا' }, { content: 'ضٍ' }, { content: 'طٌ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l5_qt_waw_kasratain.mp3' },
        answer: { content: 'وٍ' },
        wrongOptions: [{ content: 'وٌ' }, { content: 'وًا' }, { content: 'يٍ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l5_qt_sheen_dammatain.opus' },
        answer: { content: 'شٌ' },
        wrongOptions: [{ content: 'شًا' }, { content: 'شٍ' }, { content: 'سٌ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l5_qt_tha_fathatain.opus' },
        answer: { content: 'ظًا' },
        wrongOptions: [{ content: 'ظٌ' }, { content: 'ظٍ' }, { content: 'طًا' }],
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم السادس: الحروف الصغيرة
  // ═════════════════════════════════════════════════════════════════════════════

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
    id: 'l6b-sagheera-anagram-1',
    lessonName: 'تحليل كلمات قرآنية تحتوي حروفاً صغيرة 1',
    category: 'الحروف الصغيرة',
    gameType: 'Anagram',
    data: [{ blocks: ['نَٰ', 'زِ', 'عَٰ', 'تِ'], image: '/media/image/19.jpg' }, { blocks: ['وَٰ', 'حِ', 'دَ', 'ةٌ'], image: '/media/image/20.jpg' }, { blocks: ['فَ', 'جَ', 'عَ', 'لَ', 'هُ', 'ۥ'], image: '/media/image/21.jpg' }],
  },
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
    id: 'l6b-sagheera-anagram-2',
    lessonName: 'تحليل كلمات قرآنية تحتوي حروفاً صغيرة 2',
    category: 'الحروف الصغيرة',
    gameType: 'Anagram',
    data: [{ blocks: ['كَٰ', 'ذِ', 'بَ', 'ةٍ'], image: '/media/image/22.jpg' }, { blocks: ['رَ', 'سَٰ', 'لَٰ', 'تِ', 'هِ', 'ۦ'], image: '/media/image/23.jpg' }, { blocks: ['سَ', 'نَ', 'سِ', 'مُ', 'هُ', 'ۥ'], image: '/media/image/24.jpg' }],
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
  {
    id: 'l6c-sagheera-quicktest',
    lessonName: 'اختبار سريع: الحروف الصغيرة',
    category: 'الحروف الصغيرة',
    gameType: 'QuickTest',
    data: [
      {
        prompt: { type: 'audio', content: '/media/l6_qt_seen_kasra_yaa_small.opus' },
        answer: { content: 'سِۦ' },
        wrongOptions: [{ content: 'سِ' }, { content: 'شِۦ' }, { content: 'سَٰ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l6_qt_ha_damma_waw_small.opus' },
        answer: { content: 'هُۥ' },
        wrongOptions: [{ content: 'هُ' }, { content: 'حُۥ' }, { content: 'هَٰ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l6_qt_ain_fatha_alif_small.opus' },
        answer: { content: 'عَٰ' },
        wrongOptions: [{ content: 'عَ' }, { content: 'غَٰ' }, { content: 'عُۥ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l6_qt_ya_fatha_alif_small.mp3' },
        answer: { content: 'يَٰ' },
        wrongOptions: [{ content: 'يَ' }, { content: 'بَٰ' }, { content: 'يِۦ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l6_qt_waw_kasra_yaa_small.opus' },
        answer: { content: 'وِۦ' },
        wrongOptions: [{ content: 'وِ' }, { content: 'يِۦ' }, { content: 'وَٰ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l6_qt_ra_damma_waw_small.opus' },
        answer: { content: 'رُۥ' },
        wrongOptions: [{ content: 'رُ' }, { content: 'زُۥ' }, { content: 'رَٰ' }],
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم السابع: الحروف المدية
  // ═════════════════════════════════════════════════════════════════════════════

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
  {
    id: 'l7c-maddiya-anagram-1',
    lessonName: 'ترتيب: كلمات مدية ١',
    category: 'الحروف المدية',
    gameType: 'Anagram',
    data: [
      { blocks: ['هَا', 'وِ', 'يَ', 'ةٍ'], image: '/media/image/25.jpg' },
      { blocks: ['قَا', 'سِ', 'طًا'] },
      { blocks: ['رَا', 'ضِ', 'يَ', 'ةً'], image: '/media/image/27.jpg' },
      { blocks: ['أَ', 'عُو', 'ذُ'], image: '/media/image/28.jpg' },
      { blocks: ['رَ', 'ضُوا'], image: '/media/image/29.jpg' },
      { blocks: ['سُ', 'بَا', 'ةٍ'], image: '/media/image/30.jpg' },
    ],
  },
  {
    id: 'l7e-maddiya-takween',
    lessonName: 'تهجئة الحروف المدية',
    category: 'الحروف المدية',
    gameType: 'Equation',
    data: [
      { part1: 'مَـ', part2: 'ا', result: 'مَا' },
      { part1: 'ءِ', part2: 'ي', result: 'ءِي' },
      { part1: 'لـُ', part2: 'و', result: 'لُو' },
      { part1: 'لَـ', part2: 'ا', result: 'لَا' },
      { part1: 'هـِ', part2: 'ي', result: 'هِي' },
      { part1: 'كـُ', part2: 'و', result: 'كُو' },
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
  {
    id: 'l7c-maddiya-anagram-2',
    lessonName: 'ترتيب: كلمات مدية ٢',
    category: 'الحروف المدية',
    gameType: 'Anagram',
    data: [
      { blocks: ['وُ', 'جُو', 'هٌ'], image: '/media/image/31.jpg' },
      { blocks: ['أُو', 'تُوا'], image: '/media/image/32.jpg' },
      { blocks: ['جُو', 'عٍ'], image: '/media/image/33.jpg' },
      { blocks: ['أَ', 'كِي', 'دُ'], image: '/media/image/34.jpg' },
      { blocks: ['بَ', 'صِي', 'رًا'], image: '/media/image/35.jpg' },
      { blocks: ['لَ', 'كَ', 'نُو', 'دٍ'], image: '/media/image/36.jpg' },
      { blocks: ['ثُ', 'بُو', 'رًا'], image: '/media/image/37.jpg' },
    ],
  },
  {
    id: 'l7d-maddiya-quicktest',
    lessonName: 'اختبار سريع: تمييز المد',
    category: 'الحروف المدية',
    gameType: 'QuickTest',
    data: [
      {
        prompt: { type: 'audio', content: '/media/l7_qt_ta_damma_waw_madd.opus' },
        answer: { content: 'تُو' },
        wrongOptions: [{ content: 'طُ' }, { content: 'دُو' }, { content: 'طُو' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l7_qt_seen_fatha_alif_madd.opus' },
        answer: { content: 'سَا' },
        wrongOptions: [{ content: 'سَ' }, { content: 'ذَا' }, { content: 'سِي' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l7_qt_ain_kasra_yaa_madd.opus' },
        answer: { content: 'عِي' },
        wrongOptions: [{ content: 'عِ' }, { content: 'حِي' }, { content: 'عَا' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l7_qt_kha_damma_waw_madd.opus' },
        answer: { content: 'خُو' },
        wrongOptions: [{ content: 'خُ' }, { content: 'شُو' }, { content: 'خِي' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l7_qt_lam_fatha_alif_madd.opus' },
        answer: { content: 'لَا' },
        wrongOptions: [{ content: 'لَ' }, { content: 'كَا' }, { content: 'لِي' }],
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم الثامن: حرفا اللين
  // ═════════════════════════════════════════════════════════════════════════════

  {
    id: 'l8a-layyin-match-1',
    lessonName: 'التطابق: حرفا اللين ١',
    category: 'حرفا اللين',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'صَيْ' }, card2: { content: 'صَيْ' } },
      { card1: { content: 'ضِيْ' }, card2: { content: 'ضِيْ' } },
      { card1: { content: 'ذَوْ' }, card2: { content: 'ذَوْ' } },
      { card1: { content: 'دُوْ' }, card2: { content: 'دُوْ' } },
      { card1: { content: 'حًا' }, card2: { content: 'حًا' } },
      { card1: { content: 'قٍ' }, card2: { content: 'قٍ' } },
      { card1: { content: 'تٌ' }, card2: { content: 'تٌ' } },
    ],
  },
  {
    id: 'l8b-layyin-fara-1',
    lessonName: 'فرز الحروف المدية عن اللين ١',
    category: 'حرفا اللين',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'الحروف المدية',
        items: [
          { content: 'نُو' }, { content: 'سِي' },
          { content: 'كِي' }, { content: 'وُو' },
        ],
      },
      {
        name: 'حروف اللين',
        items: [
          { content: 'نَو' }, { content: 'سَيْ' },
          { content: 'كَيْ' }, { content: 'وَوْ' },
        ],
      },
    ],
  },
  {
    id: 'l8c-layyin-anagram-1',
    lessonName: 'تهجئة: حروف اللين ١',
    category: 'حرفا اللين',
    gameType: 'Anagram',
    data: [
      { blocks: ['كَيْ', 'دًا'], image: '/media/image/38.jpg' },
      { blocks: ['وَيْ', 'لٌ'], image: '/media/image/39.jpg' },
      { blocks: ['كَيْ', 'فَ'], image: '/media/image/40.jpg' },
      { blocks: ['لَيْ', 'سَ'], image: '/media/image/41.jpg' },
      { blocks: ['سَوْ', 'طَ'], image: '/media/image/42.jpg' },
      { blocks: ['قَوْ', 'لٌ'], image: '/media/image/43.jpg' },
      { blocks: ['خَوْ', 'فٍ'], image: '/media/image/44.jpg' },
    ],
  },
  {
    id: 'l8a-layyin-match-2',
    lessonName: 'التطابق: حرفا اللين ٢',
    category: 'حرفا اللين',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'هَوْ' }, card2: { content: 'هَوْ' } },
      { card1: { content: 'وَيْ' }, card2: { content: 'وَيْ' } },
      { card1: { content: 'مَوْ' }, card2: { content: 'مَوْ' } },
      { card1: { content: 'مُو' }, card2: { content: 'مُو' } },
      { card1: { content: 'هِي' }, card2: { content: 'هِي' } },
      { card1: { content: 'جًا' }, card2: { content: 'جًا' } },
      { card1: { content: 'ثٍ' }, card2: { content: 'ثٍ' } },
    ],
  },
  {
    id: 'l8b-layyin-fara-2',
    lessonName: 'فرز الحروف المدية عن اللين ٢',
    category: 'حرفا اللين',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'الحروف المدية',
        items: [
          { content: 'فُو' }, { content: 'لِي' },
          { content: 'حِي' }, { content: 'مُو' },
        ],
      },
      {
        name: 'حروف اللين',
        items: [
          { content: 'مَوْ' }, { content: 'لَيْ' },
          { content: 'حَيْ' }, { content: 'فَوْ' },
        ],
      },
    ],
  },
  {
    id: 'l8c-layyin-anagram-2',
    lessonName: 'تحليل: كلمات فيها حرفا اللين ١',
    category: 'حرفا اللين',
    gameType: 'Anagram',
    data: [
      { blocks: ['لَيْ', 'لَ', 'هُ'], image: '/media/image/45.jpg' },
      { blocks: ['رُ', 'وَيْ', 'دًا'], image: '/media/image/46.jpg' },
      { blocks: ['قُ', 'رَيْ', 'شٍ'], image: '/media/image/47.jpg' },
      { blocks: ['مَوْ', 'عُو', 'دِ'], image: '/media/image/48.jpg' },
      { blocks: ['مَيْ', 'مَ', 'نَ', 'ةِ'], image: '/media/image/49.jpg' },
      { blocks: ['عَيْ', 'نٌ'], image: '/media/image/50.jpg' },
    ],
  },
  {
    id: 'l8a-layyin-match-3',
    lessonName: 'التطابق: حرفا اللين ٣',
    category: 'حرفا اللين',
    gameType: 'MemoryMatch',
    data: [
      { card1: { content: 'كَا' }, card2: { content: 'كَا' } },
      { card1: { content: 'كَوْ' }, card2: { content: 'كَوْ' } },
      { card1: { content: 'غُو' }, card2: { content: 'غُو' } },
      { card1: { content: 'عَوْ' }, card2: { content: 'عَوْ' } },
      { card1: { content: 'يَا' }, card2: { content: 'يَا' } },
      { card1: { content: 'يَيْ' }, card2: { content: 'يَيْ' } },
      { card1: { content: 'رَيْ' }, card2: { content: 'رَيْ' } },
    ],
  },
  {
    id: 'l8b-layyin-fara-3',
    lessonName: 'فرز الحروف المدية عن اللين ٣',
    category: 'حرفا اللين',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'الحروف المدية',
        items: [
          { content: 'لَا' }, { content: 'تَا' },
          { content: 'صُو' }, { content: 'مَا' }, { content: 'كُو' },
        ],
      },
      {
        name: 'حروف اللين',
        items: [
          { content: 'لَوْ' }, { content: 'صَوْ' },
          { content: 'مَيْ' }, { content: 'كَوْ' },
        ],
      },
    ],
  },
  {
    id: 'l8c-layyin-anagram-3',
    lessonName: 'تحليل: كلمات فيها حرفا اللين ٢',
    category: 'حرفا اللين',
    gameType: 'Anagram',
    data: [
      { blocks: ['خَيْ', 'رٌ'], image: '/media/image/51.jpg' },
      { blocks: ['يَوْ', 'مٍ'], image: '/media/image/52.jpg' },
      { blocks: ['لَوْ', 'حٍ'], image: '/media/image/53.jpg' },
      { blocks: ['سَوْ', 'فَ'], image: '/media/image/54.jpg' },
      { blocks: ['طَ', 'غَوْ'], image: '/media/image/55.jpg' },
    ],
  },
  {
    id: 'l8b-layyin-fara-4',
    lessonName: 'فرز الحروف المدية عن اللين ٤',
    category: 'حرفا اللين',
    gameType: 'GroupSorting',
    data: [
      {
        name: 'الحروف المدية',
        items: [
          { content: 'سَا' }, { content: 'ظِي' },
          { content: 'هَا' }, { content: 'ثُو' }, { content: 'دُو' },
        ],
      },
      {
        name: 'حروف اللين',
        items: [
          { content: 'لَوْ' }, { content: 'ثَوْ' },
          { content: 'دَوْ' }, { content: 'سَوْ' }, { content: 'هَيْ' },
        ],
      },
    ],
  },
  {
    id: 'l8d-layyin-quicktest',
    lessonName: 'اختبار سريع: تمييز حرفي اللين',
    category: 'حرفا اللين',
    gameType: 'QuickTest',
    data: [
      {
        prompt: { type: 'audio', content: '/media/l8_qt_ha_fatha_ya_sakin.opus' },
        answer: { content: 'هَيْ' },
        wrongOptions: [{ content: 'هَوْ' }, { content: 'هِي' }, { content: 'حَيْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l8_qt_ain_fatha_ya_sakin.opus' },
        answer: { content: 'عَيْ' },
        wrongOptions: [{ content: 'عَوْ' }, { content: 'عِي' }, { content: 'غَيْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l8_qt_dhal_fatha_waw_sakin.opus' },
        answer: { content: 'ذَوْ' },
        wrongOptions: [{ content: 'ذَيْ' }, { content: 'ذُو' }, { content: 'دَوْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l8_qt_fa_fatha_ya_sakin.opus' },
        answer: { content: 'فَيْ' },
        wrongOptions: [{ content: 'فَوْ' }, { content: 'فِي' }, { content: 'قَيْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l8_qt_ya_fatha_waw_sakin.opus' },
        answer: { content: 'يَوْ' },
        wrongOptions: [{ content: 'يَيْ' }, { content: 'يُو' }, { content: 'وَوْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l8_qt_hamza_fatha_ya_sakin.opus' },
        answer: { content: 'ءَيْ' },
        wrongOptions: [{ content: 'ءَوْ' }, { content: 'إِيْ' }, { content: 'عَيْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l8_qt_jeem_fatha_waw_sakin.opus' },
        answer: { content: 'جَوْ' },
        wrongOptions: [{ content: 'جَيْ' }, { content: 'جُو' }, { content: 'حَوْ' }],
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم التاسع: الحروف الساكنة
  // ═════════════════════════════════════════════════════════════════════════════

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
    id: 'l9b-sakina-anagram-1',
    lessonName: 'تحليل: كلمات ساكنة ١',
    category: 'الحروف الساكنة',
    gameType: 'Anagram',
    data: [
      { blocks: ['شَ', 'هْ', 'رٍ'], image: '/media/image/56.jpg' },
      { blocks: ['بَ', 'طْ', 'شٍ'], image: '/media/image/57.jpg' },
      { blocks: ['أَ', 'شْ', 'تَ', 'ا', 'تً', 'ا'], image: '/media/image/58.jpg' },
      { blocks: ['فَ', 'صْ', 'لٍ'], image: '/media/image/59.jpg' },
      { blocks: ['نَ', 'عْ', 'بُ', 'دُ'], image: '/media/image/60.jpg' },
    ],
  },
  {
    id: 'l9d-sakina-takween',
    lessonName: 'تهجئة السكون',
    category: 'الحروف الساكنة',
    gameType: 'Equation',
    data: [
      { part1: 'مَـ', part2: 'نْ', result: 'مَنْ' },
      { part1: 'مِـ', part2: 'نْ', result: 'مِنْ' },
      { part1: 'مـُ', part2: 'خْ', result: 'مُخْ' },
      { part1: 'نَـ', part2: 'جْ', result: 'نَجْ' },
      { part1: 'يَـ', part2: 'كْ', result: 'يَكْ' },
      { part1: 'قَـ', part2: 'دْ', result: 'قَدْ' },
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
    id: 'l9b-sakina-anagram-2',
    lessonName: 'تحليل: كلمات ساكنة ٢',
    category: 'الحروف الساكنة',
    gameType: 'Anagram',
    data: [
      { blocks: ['نَ', 'فْ', 'سٍ'], image: '/media/image/61.jpg' },
      { blocks: ['ا', 'قْ', 'رَ', 'أْ'], image: '/media/image/62.jpg' },
      { blocks: ['زَ', 'جْ', 'رَ', 'ةٍ'], image: '/media/image/63.jpg' },
      { blocks: ['قَ', 'ضْ', 'بٍ'], image: '/media/image/64.jpg' },
      { blocks: ['مَ', 'حْ', 'فُ', 'و', 'ظٍ'], image: '/media/image/65.jpg' },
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
  {
    id: 'l9c-sakina-quicktest',
    lessonName: 'اختبار سريع: تمييز السكون',
    category: 'الحروف الساكنة',
    gameType: 'QuickTest',
    data: [
      {
        prompt: { type: 'audio', content: '/media/l9_qt_alif_fatha_ba_sakin.opus' },
        answer: { content: 'أَبْ' },
        wrongOptions: [{ content: 'أَبَ' }, { content: 'إِبْ' }, { content: 'أَتْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l9_qt_alif_kasra_zay_sakin.opus' },
        answer: { content: 'إِزْ' },
        wrongOptions: [{ content: 'إِزَ' }, { content: 'أُزْ' }, { content: 'إِرْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l9_qt_alif_damma_sad_sakin.opus' },
        answer: { content: 'أُصْ' },
        wrongOptions: [{ content: 'أُصَ' }, { content: 'أَصْ' }, { content: 'أُضْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l9_qt_alif_kasra_jeem_sakin.opus' },
        answer: { content: 'إِجْ' },
        wrongOptions: [{ content: 'إِجَ' }, { content: 'أَجْ' }, { content: 'إِحْ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l9_qt_alif_fatha_kaf_sakin.opus' },
        answer: { content: 'أَكْ' },
        wrongOptions: [{ content: 'أَكَ' }, { content: 'إِكْ' }, { content: 'أَقْ' }],
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════════════════════
  // القسم العاشر: الحروف المشددة
  // ═════════════════════════════════════════════════════════════════════════════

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
  {
    id: 'l10c-mushaddada-anagram-1',
    lessonName: 'ترتيب: كلمات مشددة ١',
    category: 'الحروف المشددة',
    gameType: 'Anagram',
    data: [
      { blocks: ['سُعْ', 'عِ', 'رَتْ'], image: '/media/image/66.jpg' },
      { blocks: ['تَ', 'نَزْ', 'زَ', 'لُ'], image: '/media/image/67.jpg' },
      { blocks: ['رَبْ', 'بُ', 'كَ'], image: '/media/image/68.jpg' },
      { blocks: ['صَدْ', 'دَ', 'قَ'], image: '/media/image/69.jpg' },
      { blocks: ['قُوْ', 'وَ', 'ةٍ'], image: '/media/image/70.jpg' },
      { blocks: ['يَ', 'ظُنْ', 'نُ'], image: '/media/image/71.jpg' },
    ],
  },
  {
    id: 'l10d-mushaddada-takween-2',
    lessonName: 'تهجئة الشدة ١',
    category: 'الحروف المشددة',
    gameType: 'Equation',
    data: [
      { part1: 'ضَـلْ', part2: 'لَ', result: 'ضَلَّ' },
      { part1: 'عَـلْ', part2: 'لَ', result: 'عَلَّ' },
      { part1: 'إنْ', part2: 'نَ', result: 'إنَّ' },
      { part1: 'رَبْ', part2: 'بًا', result: 'رَبًّا' },
    ],
  },
  {
    id: 'l10c-mushaddada-anagram-2',
    lessonName: 'ترتيب: كلمات مشددة ٢',
    category: 'الحروف المشددة',
    gameType: 'Anagram',
    data: [
      { blocks: ['تَ', 'نَفْ', 'فَ', 'سَ'], image: '/media/image/72.jpg' },
      { blocks: ['عَلْ', 'لَ', 'مَ'], image: '/media/image/73.jpg' },
      { blocks: ['وَ', 'تُ', 'حِبْ', 'بُ', 'و', 'نَ'], image: '/media/image/74.jpg' },
      { blocks: ['يَ', 'حُضْ', 'ضُ'], image: '/media/image/75.jpg' },
      { blocks: ['سُجْ', 'جِ', 'رَ', 'تْ'], image: '/media/image/76.jpg' },
    ],
  },
  {
    id: 'l10e-mushaddada-takween-3',
    lessonName: 'تهجئة الشدة ٢',
    category: 'الحروف المشددة',
    gameType: 'Equation',
    data: [
      { part1: 'سِـرْ', part2: 'رًا', result: 'سِرًّا' },
      { part1: 'حَيْ', part2: 'يـٍ', result: 'حَيٍّ' },
      { part1: 'لَمْ', part2: 'مَا', result: 'لَمَّا' },
      { part1: 'حَقْ', part2: 'قـٌ', result: 'حَقٌّ' },
      { part1: 'أَنْ', part2: 'نِي', result: 'أَنِّي' },
    ],
  },
  {
    id: 'l10b-mushaddada-quicktest',
    lessonName: 'اختبار سريع: تمييز الشدة',
    category: 'الحروف المشددة',
    gameType: 'QuickTest',
    data: [
      {
        prompt: { type: 'audio', content: '/media/l10_qt_alif_kasra_sheen_shadda_fatha.opus' },
        answer: { content: 'إِشَّ' },
        wrongOptions: [{ content: 'إِشَ' }, { content: 'أَشَّ' }, { content: 'إِسَّ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l10_qt_alif_fatha_meem_shadda_fatha.opus' },
        answer: { content: 'أَمَّ' },
        wrongOptions: [{ content: 'أَمَ' }, { content: 'إِمَّ' }, { content: 'أَنَّ' }],
      },
      {
        prompt: { type: 'audio', content: '/media/l10_qt_alif_damma_ya_shadda_fatha.opus' },
        answer: { content: 'أُيَّ' },
        wrongOptions: [{ content: 'أُيَ' }, { content: 'إِيَّ' }, { content: 'أُوَّ' }],
      },
    ],
  },

]

export const lessons = normalizeLessons(rawLessons)
