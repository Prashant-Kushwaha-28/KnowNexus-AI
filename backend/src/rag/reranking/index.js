const cosineSimilarity = (first, second) => {
  if (
    !first ||
    !second ||
    first.length !== second.length ||
    !first.length
  ) {
    return 0;
  }

  let dot = 0;
  let firstLength = 0;
  let secondLength = 0;

  for (let i = 0; i < first.length; i++) {
    dot += first[i] * second[i];

    firstLength += first[i] * first[i];

    secondLength += second[i] * second[i];
  }

  if (!firstLength || !secondLength) {
    return 0;
  }

  return dot / Math.sqrt(firstLength * secondLength);
};


const normalizeWord = word => {
  if (word === "leaves") return "leave";
  if (word.endsWith("ies") && word.length > 4) return word.slice(0, -3) + "y";
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) return word.slice(0, -1);
  return word;
};

const keywordScore = (question, content) => {
  const stopWords = [
    "the", "and", "for", "what", "how",
    "are", "does", "you", "with", "many",
    "much", "can", "could", "would",
    "this", "that", "from", "about",
    "which", "when", "where", "who",
    "have", "has", "was", "were", "will",
    "please", "tell", "is", "of", "in", "my", "our", "company", "provided"
  ];

  const words = question
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) || [];

  const terms = [...new Set(words.map(normalizeWord))].filter(
    word => word.length > 2 &&
      !stopWords.includes(word)
  );

  if (!terms.length) {
    return 0;
  }

  const documentWords = new Set(
    (content.toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || []).map(normalizeWord)
  );

  let matched = 0;

  for (const term of terms) {
    if (documentWords.has(term)) {
      matched++;
    }
  }

  return matched / terms.length;
};

module.exports = {
  cosineSimilarity,
  keywordScore
};