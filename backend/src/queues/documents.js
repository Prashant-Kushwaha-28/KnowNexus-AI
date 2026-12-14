const { Queue } = require("bullmq");
const IORedis = require("ioredis");

const connection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  connectTimeout: 5000
});

const documentQueue = new Queue("document-processing", {
  connection: connection
});

const addDocumentJob = async (documentId) => {
  const job = await documentQueue.add(
    "process-document",
    {
      documentId: String(documentId)
    },
    {
      attempts: 3,

      backoff: {
        type: "exponential",
        delay: 2000
      },

      removeOnComplete: 100,
      removeOnFail: 200
    }
  );

  return job;
};

module.exports = {
  documentQueue,
  addDocumentJob
};