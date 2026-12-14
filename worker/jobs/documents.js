const path = require("path");

require("../../backend/node_modules/dotenv").config({
  path: path.join(__dirname, "../../.env")
});

const { Worker } = require("../../backend/node_modules/bullmq");

const connection = require("../../backend/src/config/redis");

const connectDB = require("../../backend/src/config/database");

const processDocument = require("../processors/document");


const startWorker = async () => {
  try {
    await connectDB();

    const worker = new Worker(
      "document-processing",
      processDocument,
      {
        connection: connection,
        concurrency: Number(process.env.WORKER_CONCURRENCY) || 2
      }
    );

    worker.on("completed", (job) => {
      console.log(`Document job ${job.id} completed`);
    });

    worker.on("failed", (job, error) => {
      console.log(
        `Document job ${job?.id} failed:`,
        error.message
      );
    });

    worker.on("error", (error) => {
      console.log("Worker error:", error.message);
    });

    console.log("Document worker started successfully");

  } catch (error) {
    console.log("Worker startup failed:", error.message);
    process.exit(1);
  }
};

startWorker();