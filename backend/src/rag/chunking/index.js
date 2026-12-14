const chunk = (text, pageNumber = 1, size = 1000, overlap = 180) => {
  if (!Number.isInteger(size) || !Number.isInteger(overlap) || size <= 0 || overlap < 0 || overlap >= size) {
    throw new Error("Invalid chunk settings");
  }
  const content = String(text || "").replace(/[^\S\n]+/g, " ").trim();
  const chunks = [];
  let start = 0;
  while (start < content.length) {
    let end = Math.min(start + size, content.length);
    if (end < content.length) {
      const part = content.slice(start, end);
      const boundary = Math.max(part.lastIndexOf(". ") + 1, part.lastIndexOf("? ") + 1, part.lastIndexOf("! ") + 1, part.lastIndexOf("\n") + 1);
      const space = part.lastIndexOf(" ");
      if (boundary > Math.max(size * 0.6, overlap)) end = start + boundary;
      else if (space > Math.max(size * 0.6, overlap)) end = start + space;
    }
    const part = content.slice(start, end).trim();
    if (part) chunks.push({ content: part, pageNumber });
    if (end === content.length) break;
    let next = end - overlap;
    if (overlap && next > start && !/\s/.test(content[next - 1])) {
      const space = content.slice(next, end).search(/\s/);
      if (space >= 0) next += space + 1;
    }
    start = Math.max(start + 1, next);
  }
  return chunks;
};
module.exports = { chunk };
