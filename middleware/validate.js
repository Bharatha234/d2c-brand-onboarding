const Brand = require("../models/Brand");

function validateCreateBrand(req, res, next) {
  const { brand_name, founder_name, category, monthly_revenue } = req.body;
  const errors = [];

  if (!brand_name || String(brand_name).trim() === "")
    errors.push("brand_name is required");
  if (!founder_name || String(founder_name).trim() === "")
    errors.push("founder_name is required");
  if (!category || String(category).trim() === "")
    errors.push("category is required");
  if (monthly_revenue !== undefined && (isNaN(monthly_revenue) || Number(monthly_revenue) < 0))
    errors.push("monthly_revenue must be a non-negative number");

  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation failed", details: errors });
  }
  next();
}

function validateStatusTransition(req, res, next) {
  const { status } = req.body;

  if (!status) return res.status(400).json({ error: "status is required" });
  if (!Brand.STATUS_ORDER.includes(status)) {
    return res.status(400).json({
      error: "Invalid status",
      allowed: Brand.STATUS_ORDER,
    });
  }
  next();
}

function validateNote(req, res, next) {
  const { note } = req.body;
  if (!note || String(note).trim() === "") {
    return res.status(400).json({ error: "note cannot be empty" });
  }
  next();
}

module.exports = { validateCreateBrand, validateStatusTransition, validateNote };
