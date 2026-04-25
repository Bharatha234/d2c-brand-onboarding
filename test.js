const http = require("http");

const BASE = "http://localhost:3000";
let passed = 0;
let failed = 0;

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: { "Content-Type": "application/json" },
    };
    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on("error", reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

function assert(label, condition, details = "") {
  if (condition) {
    console.log(`  ✅ ${label}`);
    passed++;
  } else {
    console.log(`  ❌ ${label}${details ? ` — ${details}` : ""}`);
    failed++;
  }
}

async function runTests() {
  console.log("\n══════════════════════════════════════════");
  console.log("  D2C Brand Onboarding API — Test Suite  ");
  console.log("══════════════════════════════════════════\n");

  // ── 1. Create Brand (valid) ──────────────────────────────────
  console.log("1. POST /api/brands — Create Brand");
  const c1 = await request("POST", "/api/brands", {
    brand_name: "GlowSkin",
    founder_name: "Ankit Sharma",
    category: "Skincare",
    monthly_revenue: 500000,
    website: "https://glowskin.com",
  });
  assert("Status 201", c1.status === 201, JSON.stringify(c1.body));
  assert("Has id", !!c1.body.id);
  assert("Default status is SUBMITTED", c1.body.status === "SUBMITTED");
  assert("Has created_at", !!c1.body.created_at);
  const brandId = c1.body.id;

  const c2 = await request("POST", "/api/brands", {
    brand_name: "FitFuel",
    founder_name: "Priya Patel",
    category: "Nutrition",
    monthly_revenue: 200000,
  });
  assert("Second brand created", c2.status === 201);
  const brand2Id = c2.body.id;

  // ── 2. Validation errors ─────────────────────────────────────
  console.log("\n2. POST /api/brands — Validation");
  const v1 = await request("POST", "/api/brands", { founder_name: "X", category: "Y" });
  assert("Missing brand_name → 400", v1.status === 400);

  const v2 = await request("POST", "/api/brands", {
    brand_name: "X", founder_name: "Y", category: "Z", monthly_revenue: -100,
  });
  assert("Negative revenue → 400", v2.status === 400);

  // ── 3. List brands ───────────────────────────────────────────
  console.log("\n3. GET /api/brands — List");
  const list = await request("GET", "/api/brands");
  assert("Status 200", list.status === 200);
  assert("Returns array", Array.isArray(list.body));
  assert("At least 2 brands", list.body.length >= 2);

  // ── 4. Filter by status ──────────────────────────────────────
  console.log("\n4. GET /api/brands?status=SUBMITTED — Filter");
  const f1 = await request("GET", "/api/brands?status=SUBMITTED");
  assert("Status 200", f1.status === 200);
  assert("All returned are SUBMITTED", f1.body.every((b) => b.status === "SUBMITTED"));

  const f2 = await request("GET", "/api/brands?category=Skincare");
  assert("Filter by category works", f2.body.every((b) => b.category === "Skincare"));

  // ── 5. Get single brand ──────────────────────────────────────
  console.log("\n5. GET /api/brands/:id");
  const g1 = await request("GET", `/api/brands/${brandId}`);
  assert("Status 200", g1.status === 200);
  assert("Has notes array", Array.isArray(g1.body.notes));

  const g2 = await request("GET", "/api/brands/99999");
  assert("Non-existent brand → 404", g2.status === 404);

  // ── 6. Status transitions ────────────────────────────────────
  console.log("\n6. PATCH /api/brands/:id/status — Valid Transitions");
  const s1 = await request("PATCH", `/api/brands/${brandId}/status`, { status: "UNDER_REVIEW" });
  assert("SUBMITTED → UNDER_REVIEW", s1.status === 200 && s1.body.status === "UNDER_REVIEW");

  const s2 = await request("PATCH", `/api/brands/${brandId}/status`, { status: "SHORTLISTED" });
  assert("UNDER_REVIEW → SHORTLISTED", s2.status === 200 && s2.body.status === "SHORTLISTED");

  const s3 = await request("PATCH", `/api/brands/${brandId}/status`, { status: "ACCEPTED" });
  assert("SHORTLISTED → ACCEPTED", s3.status === 200 && s3.body.status === "ACCEPTED");

  console.log("\n7. PATCH /api/brands/:id/status — Invalid Transitions");
  // Try going backward
  const i1 = await request("PATCH", `/api/brands/${brand2Id}/status`, { status: "SHORTLISTED" });
  assert("SUBMITTED → SHORTLISTED (skip) → 422", i1.status === 422);

  const i2 = await request("PATCH", `/api/brands/${brand2Id}/status`, { status: "SUBMITTED" });
  assert("SUBMITTED → SUBMITTED (same) → 422", i2.status === 422);

  // Move brand2 to UNDER_REVIEW then try backward
  await request("PATCH", `/api/brands/${brand2Id}/status`, { status: "UNDER_REVIEW" });
  const i3 = await request("PATCH", `/api/brands/${brand2Id}/status`, { status: "SUBMITTED" });
  assert("UNDER_REVIEW → SUBMITTED (backward) → 422", i3.status === 422);

  // Final status lock
  const i4 = await request("PATCH", `/api/brands/${brandId}/status`, { status: "REJECTED" });
  assert("ACCEPTED → REJECTED (final lock) → 422", i4.status === 422);

  assert("Error body has 'error' field", !!i1.body.error);

  // ── 8. Notes ─────────────────────────────────────────────────
  console.log("\n8. POST /api/brands/:id/notes");
  const n1 = await request("POST", `/api/brands/${brandId}/notes`, { note: "Strong Instagram presence" });
  assert("Note created → 201", n1.status === 201);
  assert("Note has id", !!n1.body.id);
  assert("Note linked to brand", n1.body.brand_id === brandId);

  const n2 = await request("POST", `/api/brands/${brandId}/notes`, { note: "" });
  assert("Empty note → 400", n2.status === 400);

  const n3 = await request("POST", "/api/brands/99999/notes", { note: "Orphan" });
  assert("Note on non-existent brand → 404", n3.status === 404);

  // Notes appear in brand detail
  const gWithNotes = await request("GET", `/api/brands/${brandId}`);
  assert("Notes appear in GET /:id", gWithNotes.body.notes.length >= 1);

  // ── 9. Dashboard summary ─────────────────────────────────────
  console.log("\n9. GET /api/brands/summary");
  const sum = await request("GET", "/api/brands/summary");
  assert("Status 200", sum.status === 200);
  assert("Has total", typeof sum.body.total === "number");
  assert("Has all status keys", 
    ["submitted", "under_review", "shortlisted", "accepted", "rejected"]
      .every((k) => typeof sum.body[k] === "number")
  );
  assert("Total = sum of statuses",
    sum.body.total === sum.body.submitted + sum.body.under_review +
    sum.body.shortlisted + sum.body.accepted + sum.body.rejected
  );

  // ── Results ──────────────────────────────────────────────────
  console.log("\n══════════════════════════════════════════");
  console.log(`  Results: ${passed} passed, ${failed} failed`);
  console.log("══════════════════════════════════════════\n");

  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error("Test runner error:", err);
  process.exit(1);
});
