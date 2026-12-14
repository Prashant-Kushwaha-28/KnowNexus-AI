const express = require("express");

const {
  listConversations,
  createConversation,
  getConversation,
  updateConversation,
  deleteConversation
} = require("../controllers/conversationController");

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
router.use(authorize("ai:chat"));

router.get("/", recordRoute, listConversations);

router.post("/", recordRoute, createConversation);

router.get("/:id", recordRoute, getConversation);

router.put("/:id", recordRoute, updateConversation);

router.delete("/:id", recordRoute, deleteConversation);

module.exports = router; 