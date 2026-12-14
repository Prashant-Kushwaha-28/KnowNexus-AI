const getEmbeddingModel = () =>
  (process.env.EMBEDDING_MODEL || "gemini-embedding-001").replace(/^models\//, "");

const createEmbedding = async (text, taskType = "RETRIEVAL_DOCUMENT") => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing");

  const model = getEmbeddingModel();
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:embedContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        model: `models/${model}`,
        content: { parts: [{ text }] },
        taskType,
        outputDimensionality: 768
      }),
      signal: AbortSignal.timeout(60000)
    }
  );
  if (!response.ok) throw Object.assign(new Error(`Gemini embedding failed: HTTP ${response.status}. Check model, API key and quota.`), {statusCode:502});
  const data = await response.json();
  const vector = data.embedding?.values;
  if (!Array.isArray(vector) || vector.length !== 768 || !vector.every(Number.isFinite)) {
    throw new Error("Invalid Gemini embedding");
  }
  return vector;
};

module.exports = { createEmbedding, getEmbeddingModel };
