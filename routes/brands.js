const express = require("express");
const router = express.Router();
const BrandController = require("../controllers/brandController");
const { validateCreateBrand, validateStatusTransition, validateNote } = require("../middleware/validate");

// Dashboard summary — must come before /:id to avoid conflict
router.get("/summary", BrandController.summary);

// Brand CRUD
router.post("/", validateCreateBrand, BrandController.create);
router.get("/", BrandController.list);
router.get("/:id", BrandController.getOne);

// Status management
router.patch("/:id/status", validateStatusTransition, BrandController.updateStatus);

// Notes
router.post("/:id/notes", validateNote, BrandController.addNote);

module.exports = router;
