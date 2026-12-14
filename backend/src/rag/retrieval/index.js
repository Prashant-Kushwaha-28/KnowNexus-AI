const DocumentChunk = require("../../models/DocumentChunk");
const Document = require("../../models/Document");

const { createEmbedding, getEmbeddingModel } = require("../embeddings");

const {
  cosineSimilarity,
  keywordScore
} = require("../reranking");


const retrieveChunks = async ({
  question,
  organizationId,
  knowledgeBaseIds = [],
  documentId,
  topK = 5
}) => {

  if (!organizationId || !knowledgeBaseIds.length) {
    return [];
  }

  const filter = {
    knowledgeBaseId: {
      $in: knowledgeBaseIds
    }
  };

  if (organizationId) {
    filter.organizationId = organizationId;
  }

  const documentFilter = {
    ...filter,
    processingStatus: "Completed"
  };

  if (documentId) {
    documentFilter._id = documentId;
  }

  const documentIds = await Document.distinct(
    "_id",
    documentFilter
  );

  if (!documentIds.length) {
    return [];
  }

  const chunks = await DocumentChunk.find({
    ...filter,
    documentId: {
      $in: documentIds
    }
  }).lean();

  if (!chunks.length) {
    return [];
  }

  if (!chunks.some(c => c.metadata?.embeddingModel === getEmbeddingModel() && c.embedding?.length === 768)) {
    throw Object.assign(new Error("Documents need reprocessing with Gemini embeddings"), {statusCode:409});
  }
  const queryVector = await createEmbedding(question, "RETRIEVAL_QUERY");

  const results = [];

  for (const chunk of chunks) {

    if (chunk.metadata?.embeddingModel !== getEmbeddingModel() ||
        !Array.isArray(chunk.embedding) || chunk.embedding.length !== queryVector.length) {
      continue;
    }

    const similarity = cosineSimilarity(
      queryVector,
      chunk.embedding
    );

    const keyword = keywordScore(
      question,
      chunk.content
    );

    const score = (similarity * 0.7) + (keyword * 0.3);

    if (score < 0.35) {
      continue;
    }

    results.push({
      ...chunk,
      score: score
    });
  }

  results.sort((a, b) => b.score - a.score);

  const limit = Math.max(
    1,
    Math.min(Math.floor(Number(topK) || 5), 10)
  );

  return results.slice(0, limit);
};

module.exports = { retrieveChunks };