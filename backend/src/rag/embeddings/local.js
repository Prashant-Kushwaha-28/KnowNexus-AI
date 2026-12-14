// Legacy hash embedding helper; not used by the Gemini pipeline.
const localEmbedding = (text, size = 128) => {
  const vector = Array(size).fill(0);

  const words = String(text || "")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) || [];

  for (const word of words) {
    let hash = 0;

    for (let i = 0; i < word.length; i++) {
      hash = (hash * 31 + word.charCodeAt(i)) | 0;
    }

    const index = Math.abs(hash) % size;

    vector[index] += 1;
  }

  let sum = 0;

  for (const value of vector) {
    sum += value * value;
  }

  const length = Math.sqrt(sum) || 1;

  return vector.map(value => value / length);
};

module.exports = { localEmbedding };