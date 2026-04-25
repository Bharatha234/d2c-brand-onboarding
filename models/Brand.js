const { run, all, get } = require("../db/database");

const STATUS_ORDER = ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "ACCEPTED", "REJECTED"];
const FINAL_STATUSES = ["ACCEPTED", "REJECTED"];

function isValidTransition(current, next) {
  if (FINAL_STATUSES.includes(current)) return false;

  const currentIdx = STATUS_ORDER.indexOf(current);
  const nextIdx = STATUS_ORDER.indexOf(next);

  // Must go forward by exactly 1 step (except SHORTLISTED → ACCEPTED or REJECTED)
  if (current === "SHORTLISTED") {
    return next === "ACCEPTED" || next === "REJECTED";
  }

  return nextIdx === currentIdx + 1;
}

const Brand = {
  create({ brand_name, founder_name, category, monthly_revenue = 0, website = null }) {
    const id = run(
      `INSERT INTO brands (brand_name, founder_name, category, monthly_revenue, website)
       VALUES (?, ?, ?, ?, ?)`,
      [brand_name, founder_name, category, monthly_revenue, website]
    );
    return Brand.findById(id);
  },

  findAll({ status, category } = {}) {
    let sql = "SELECT * FROM brands WHERE 1=1";
    const params = [];
    if (status) { sql += " AND status = ?"; params.push(status); }
    if (category) { sql += " AND category = ?"; params.push(category); }
    sql += " ORDER BY created_at DESC";
    return all(sql, params);
  },

  findById(id) {
    return get("SELECT * FROM brands WHERE id = ?", [id]);
  },

  updateStatus(id, newStatus) {
    run(
      `UPDATE brands SET status = ?, updated_at = datetime('now') WHERE id = ?`,
      [newStatus, id]
    );
    return Brand.findById(id);
  },

  summary() {
    const rows = all(`
      SELECT status, COUNT(*) as count FROM brands GROUP BY status
    `);
    const counts = { total: 0, submitted: 0, under_review: 0, shortlisted: 0, accepted: 0, rejected: 0 };
    rows.forEach(({ status, count }) => {
      counts.total += count;
      const key = status.toLowerCase().replace("_", "_");
      if (key === "submitted") counts.submitted = count;
      else if (key === "under_review") counts.under_review = count;
      else if (key === "shortlisted") counts.shortlisted = count;
      else if (key === "accepted") counts.accepted = count;
      else if (key === "rejected") counts.rejected = count;
    });
    return counts;
  },

  isValidTransition,
  STATUS_ORDER,
  FINAL_STATUSES,
};

module.exports = Brand;
