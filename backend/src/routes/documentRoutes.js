const express = require("express");

const {
  uploadDocuments,
  listDocuments,
  getDocument,
  deleteDocument,
  reprocessDocument
} = require("../controllers/documentController");

const {
  authenticate,
  authorize,
  requireOrganization
} = require("../middleware/auth");

const upload = require("../middleware/upload");

const router = express.Router();
const recordRoute = (req, res, next) => {
  req.metricRoute = req.baseUrl + req.route.path;
  next();
};

router.use(authenticate);
router.use(requireOrganization);

router.post(
  "/upload", recordRoute,
  authorize("documents:create"),
  upload.array("files", 1),
  uploadDocuments
);

router.post(
  "/bulk-upload", recordRoute,
  authorize("documents:create"),
  upload.array("files", 10),
  uploadDocuments
);

router.get("/", recordRoute, authorize("documents:read"), listDocuments);

router.get("/:id", recordRoute, authorize("documents:read"), getDocument);

router.delete("/:id", recordRoute, authorize("documents:delete"), deleteDocument);

router.post(
  "/:id/reprocess", recordRoute,
  authorize("documents:update"),
  reprocessDocument
);

module.exports = router;