const Brand = require("../models/Brand");
const Note = require("../models/Note");

const BrandController = {
  // POST /api/brands
  create(req, res) {
    try {
      const { brand_name, founder_name, category, monthly_revenue, website } = req.body;
      const brand = Brand.create({
        brand_name: String(brand_name).trim(),
        founder_name: String(founder_name).trim(),
        category: String(category).trim(),
        monthly_revenue: monthly_revenue !== undefined ? Number(monthly_revenue) : 0,
        website: website || null,
      });
      return res.status(201).json(brand);
    } catch (err) {
      return res.status(500).json({ error: "Failed to create brand", details: err.message });
    }
  },

  // GET /api/brands
  list(req, res) {
    try {
      const { status, category } = req.query;
      const brands = Brand.findAll({ status, category });
      return res.json(brands);
    } catch (err) {
      return res.status(500).json({ error: "Failed to fetch brands", details: err.message });
    }
  },

  // GET /api/brands/summary
  summary(req, res) {
    try {
      const data = Brand.summary();
      return res.json(data);
    } catch (err) {
      return res.status(500).json({ error: "Failed to fetch summary", details: err.message });
    }
  },

  // GET /api/brands/:id
  getOne(req, res) {
    try {
      const brand = Brand.findById(req.params.id);
      if (!brand) return res.status(404).json({ error: "Brand not found" });
      const notes = Note.findByBrandId(brand.id);
      return res.json({ ...brand, notes });
    } catch (err) {
      return res.status(500).json({ error: "Failed to fetch brand", details: err.message });
    }
  },

  // PATCH /api/brands/:id/status
  updateStatus(req, res) {
    try {
      const brand = Brand.findById(req.params.id);
      if (!brand) return res.status(404).json({ error: "Brand not found" });

      const { status: newStatus } = req.body;

      if (!Brand.isValidTransition(brand.status, newStatus)) {
        return res.status(422).json({
          error: "Invalid status transition",
          current: brand.status,
          attempted: newStatus,
          hint: `Valid next statuses from '${brand.status}': ${getValidNextStatuses(brand.status).join(", ") || "none (final status)"}`,
        });
      }

      const updated = Brand.updateStatus(brand.id, newStatus);
      return res.json(updated);
    } catch (err) {
      return res.status(500).json({ error: "Failed to update status", details: err.message });
    }
  },

  // POST /api/brands/:id/notes
  addNote(req, res) {
    try {
      const brand = Brand.findById(req.params.id);
      if (!brand) return res.status(404).json({ error: "Brand not found" });

      const note = Note.create(brand.id, String(req.body.note).trim());
      return res.status(201).json(note);
    } catch (err) {
      return res.status(500).json({ error: "Failed to add note", details: err.message });
    }
  },
};

function getValidNextStatuses(current) {
  if (Brand.FINAL_STATUSES.includes(current)) return [];
  if (current === "SHORTLISTED") return ["ACCEPTED", "REJECTED"];
  const idx = Brand.STATUS_ORDER.indexOf(current);
  return idx < Brand.STATUS_ORDER.length - 1 ? [Brand.STATUS_ORDER[idx + 1]] : [];
}

module.exports = BrandController;
