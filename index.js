const express = require("express");
const { getDb } = require("./db/database");
const brandRoutes = require("./routes/brands");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Request logger
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Routes
app.use("/api/brands", brandRoutes);

// Health check
app.get("/health", (_req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

// 404 handler
app.use((_req, res) => res.status(404).json({ error: "Route not found" }));

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

// Init DB then start server
getDb().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 D2C Brand Onboarding API running on http://localhost:${PORT}`);
    console.log(`\n📋 Available endpoints:`);
    console.log(`   POST   /api/brands`);
    console.log(`   GET    /api/brands`);
    console.log(`   GET    /api/brands/summary`);
    console.log(`   GET    /api/brands/:id`);
    console.log(`   PATCH  /api/brands/:id/status`);
    console.log(`   POST   /api/brands/:id/notes`);
    console.log(`   GET    /health\n`);
  });
}).catch(err => {
  console.error("Failed to initialize database:", err);
  process.exit(1);
});

module.exports = app;
