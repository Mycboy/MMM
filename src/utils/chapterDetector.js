const NUMBER_WORDS =
  'zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred';

const COMPOUND_NUMBER_WORD = `(?:${NUMBER_WORDS})(?:[\\s-]+(?:${NUMBER_WORDS}))*`;
const ROMAN_NUMERAL = '[ivxlcdm]+';
const CHAPTER_NUMBER = `(?:\\d+|${ROMAN_NUMERAL}|${COMPOUND_NUMBER_WORD})`;

const CHAPTER_OR_PART_REGEX = new RegExp(
  `^(?:chapter|part)\\s+${CHAPTER_NUMBER}(?:\\s*[:.\\-–—]\\s*.*|\\s+[A-Z0-9"“‘'].*)?$`,
  'i',
);

const PROLOGUE_OR_EPILOGUE_REGEX =
  /^(?:prologue|epilogue)(?:\s*[:.\-–—]\s*.*)?$/i;

export function generateChapterId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `chap-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function stripControlCharacters(text) {
  let result = '';
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if ((code >= 32 && code !== 127) || code === 9 || code === 10) {
      result += text[i];
    }
  }
  return result;
}

export function cleanExtractedText(rawText) {
  if (typeof rawText !== 'string') return '';

  const normalized = rawText
    .replace(/\r\n?/g, '\n')
    .replace(/\f/g, '\n\n')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');

  return stripControlCharacters(normalized)
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function countWords(text) {
  if (typeof text !== 'string') return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function isChapterHeading(rawLine) {
  if (typeof rawLine !== 'string') return false;
  const line = rawLine.trim().replace(/\s+/g, ' ');
  if (!line || line.length > 120) return false;

  return (
    CHAPTER_OR_PART_REGEX.test(line) || PROLOGUE_OR_EPILOGUE_REGEX.test(line)
  );
}

export function detectChapters(rawText) {
  const cleaned = cleanExtractedText(rawText);
  if (!cleaned) return [];

  const lines = cleaned.split('\n');
  const sections = [];

  let currentTitle = null;
  let currentLines = [];

  const pushSection = (title, bodyLines) => {
    const content = bodyLines.join('\n').replace(/^\n+|\n+$/g, '').trim();
    if (!title && !content) return;

    sections.push({
      id: generateChapterId(),
      title: title || 'Introduction',
      content,
      wordCount: countWords(content),
      order: sections.length,
    });
  };

  for (const line of lines) {
    if (isChapterHeading(line)) {
      if (currentTitle !== null || currentLines.some((l) => l.trim() !== '')) {
        pushSection(currentTitle, currentLines);
      }
      currentTitle = line.trim().replace(/\s+/g, ' ');
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  if (currentTitle !== null || currentLines.some((l) => l.trim() !== '')) {
    if (sections.length === 0 && currentTitle === null) {
      pushSection('Chapter 1', currentLines);
    } else {
      pushSection(currentTitle, currentLines);
    }
  }

  if (sections.length === 0) {
    return [
      {
        id: generateChapterId(),
        title: 'Chapter 1',
        content: cleaned,
        wordCount: countWords(cleaned),
        order: 0,
      },
    ];
  }

  return sections;
}
