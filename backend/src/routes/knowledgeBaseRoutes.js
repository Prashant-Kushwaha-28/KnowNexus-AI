const express = require("express");

const {
  listKnowledgeBases,
  createKnowledgeBase,
  getKnowledgeBase,
  updateKnowledgeBase,
  deleteKnowledgeBase
} = require("../controllers/knowledgeBaseController");

const {
  authenticate,
  authorize,
  requireOrganization
} = require("../middleware/auth");

const router = express.Router();
const recordRoute = (req, res, next) => {
  req.metricRoute = req.baseUrl + req.route.path;
  next();
};

router.use(authenticate);
router.use(requireOrganization);

router.get("/", recordRoute, authorize("knowledgebases:read"), listKnowledgeBases);

router.post("/", recordRoute, authorize("knowledgebases:create"), createKnowledgeBase);

router.get("/:id", recordRoute, authorize("knowledgebases:read"), getKnowledgeBase);

router.put("/:id", recordRoute, authorize("knowledgebases:update"), updateKnowledgeBase);

router.delete("/:id", recordRoute, authorize("knowledgebases:delete"), deleteKnowledgeBase);

module.exports = router;