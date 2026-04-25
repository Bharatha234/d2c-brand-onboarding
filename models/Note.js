const { run, all } = require("../db/database");

const Note = {
  create(brand_id, note) {
    const id = run(
      "INSERT INTO notes (brand_id, note) VALUES (?, ?)",
      [brand_id, note]
    );
    return all("SELECT * FROM notes WHERE id = ?", [id])[0];
  },

  findByBrandId(brand_id) {
    return all(
      "SELECT * FROM notes WHERE brand_id = ? ORDER BY created_at DESC",
      [brand_id]
    );
  },
};

module.exports = Note;
