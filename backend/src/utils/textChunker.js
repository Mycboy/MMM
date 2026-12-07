const DEFAULT_MAX_CHUNK_CHARS = 12000;

function findSplitBoundary(text, start, targetEnd) {
  const minSplit = start + Math.floor((targetEnd - start) * 0.5);

  const paragraphBreak = text.lastIndexOf('\n\n', targetEnd);
  if (paragraphBreak >= minSplit) {
    return paragraphBreak + 2;
  }

  const lineBreak = text.lastIndexOf('\n', targetEnd);
  if (lineBreak >= minSplit) {
    return lineBreak + 1;
  }

  const sentenceBreak = text.lastIndexOf('. ', targetEnd);
  if (sentenceBreak >= minSplit) {
    return sentenceBreak + 2;
  }

  const spaceBreak = text.lastIndexOf(' ', targetEnd);
  if (spaceBreak >= minSplit) {
    return spaceBreak + 1;
  }

  return targetEnd;
}

export function splitChapterIntoChunks(
  content,
  maxChunkChars = DEFAULT_MAX_CHUNK_CHARS,
) {
  if (typeof content !== 'string' || content.length === 0) {
    return [];
  }

  if (content.length <= maxChunkChars) {
    return [
      {
        index: 0,
        totalChunks: 1,
        text: content,
        startOffset: 0,
        endOffset: content.length,
      },
    ];
  }

  const chunks = [];
  let cursor = 0;

  while (cursor < content.length) {
    const remaining = content.length - cursor;
    if (remaining <= maxChunkChars) {
      chunks.push({
        index: chunks.length,
        totalChunks: 0,
        text: content.slice(cursor),
        startOffset: cursor,
        endOffset: content.length,
      });
      break;
    }

    const rawEnd = cursor + maxChunkChars;
    const splitAt = findSplitBoundary(content, cursor, rawEnd);
    const safeEnd = splitAt > cursor ? splitAt : rawEnd;

    chunks.push({
      index: chunks.length,
      totalChunks: 0,
      text: content.slice(cursor, safeEnd),
      startOffset: cursor,
      endOffset: safeEnd,
    });

    cursor = safeEnd;
  }

  const total = chunks.length;
  return chunks.map((chunk) => ({
    ...chunk,
    totalChunks: total,
  }));
}

export { DEFAULT_MAX_CHUNK_CHARS };
