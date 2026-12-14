const Document = require("../../backend/src/models/Document");

const DocumentChunk = require("../../backend/src/models/DocumentChunk");

const { extractPages } = require("../../backend/src/rag/ingestion");

const { chunk } = require("../../backend/src/rag/chunking");

const {
  createEmbedding,
  getEmbeddingModel,
} = require("../../backend/src/rag/embeddings");

const processDocument = async (job) => {
  const documentId = job.data.documentId;

  const document = await Document.findById(documentId).select("+storagePath");

  if (!document) {
    return;
  }

  try {
    document.processingStatus = "Extracting Text";
    document.processingError = "";

    await document.save();

    const pages = await extractPages(document.storagePath, document.fileType);
    document.processingStatus = "Chunking";

    await document.save();

    const chunks = [];

    for (const page of pages) {
      const pageChunks = chunk(page.content, page.pageNumber);

      chunks.push(...pageChunks);
    }

    if (!chunks.length) {
      throw new Error("No readable text found in this document");
    }

    // Generate embeddings

    document.processingStatus = "Generating Embeddings";

    await document.save();

    const rows = [];

    for (let i = 0; i < chunks.length; i++) {
      const currentChunk = chunks[i];

      const embedding = await createEmbedding(currentChunk.content);

      rows.push({
        organizationId: document.organizationId,

        knowledgeBaseId: document.knowledgeBaseId,

        documentId: document._id,

        chunkIndex: i,

        content: currentChunk.content,

        pageNumber: currentChunk.pageNumber,

        embedding: embedding,

        metadata: {
          originalName: document.originalName,

          version: document.version,

          embeddingModel: getEmbeddingModel(),

          embeddingDimensions: embedding.length,
        },
      });
    }

    // Save chunks in MongoDB

    document.processingStatus = "Indexing";

    await document.save();

    const session = await Document.startSession();
    try {
      await session.withTransaction(async () => {
        await DocumentChunk.deleteMany(
          { documentId: document._id, organizationId: document.organizationId },
          { session },
        );
        await DocumentChunk.insertMany(rows, { session });
        await Document.updateOne(
          { _id: document._id },
          { $set: { processingStatus: "Completed", processingError: "" } },
          { session },
        );
      });
    } finally {
      await session.endSession();
    }
  } catch (error) {
    const totalAttempts = job.opts.attempts || 1;

    const currentAttempt = job.attemptsMade + 1;

    if (currentAttempt >= totalAttempts) {
      document.processingStatus = "Failed";
    } else {
      document.processingStatus = "Queued";
    }

    document.processingError = error.message;

    await document.save();

    throw error;
  }
};

module.exports = processDocument;
