const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const promClient = require("prom-client");
const authRoutes = require("./routes/authRoutes");
const organizationRoutes = require("./routes/organizationRoutes");
const userRoutes = require("./routes/userRoutes");
const knowledgeBaseRoutes = require("./routes/knowledgeBaseRoutes");
const documentRoutes = require("./routes/documentRoutes");
const aiRoutes = require("./routes/aiRoutes");
const conversationRoutes = require("./routes/conversationRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
promClient.collectDefaultMetrics();

const apiDuration = new promClient.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route", "status"]
});

app.use(helmet());
app.use(cors({
  origin: (process.env.FRONTEND_URL || "http://localhost:5173").split(","),
  credentials: true
}));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/api", rateLimit({ windowMs: 60 * 1000, limit: 180 }));

app.use((req, res, next) => {
  const end = apiDuration.startTimer();
  res.on("finish", () => end({
    method: req.method,
    route: req.metricRoute || (req.route ? String(req.route.path) : "unmatched"),
    status: String(res.statusCode)
  }));
  next();
});

app.get("/api/health", (req, res) => res.json({ success: true, message: "API is healthy" }));
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", promClient.register.contentType);
  try {
    res.end(await promClient.register.metrics());
  } catch (error) {
    res.status(500).end("Metrics unavailable");
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/join-requests", require("./routes/joinRoutes"));
app.use("/api/organizations", organizationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/knowledge-bases", knowledgeBaseRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/analytics", analyticsRoutes);

app.use((req, res) => res.status(404).json({ success: false, message: "API route not found" }));
app.use(errorHandler);

module.exports = app;
