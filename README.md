# D2C Brand Onboarding & Tracking API

A Node.js + Express REST API for managing D2C brand applications — review submissions, track evaluation status, add internal notes, and monitor pipeline health.

---

## Stack

- **Runtime**: Node.js
- **Framework**: Express
- **Database**: SQLite via sql.js (zero native dependencies, file-persisted)
- **Structure**: MVC — `routes/` · `controllers/` · `models/` · `middleware/` · `db/`

---

## Setup

```bash
npm install
npm start          # production
npm run dev        # with file watching (Node 18+)
npm test           # run test suite (server must be running)
```

Server starts at **http://localhost:3000**

---

## Folder Structure

```
d2c-onboarding/
├── index.js                   # Entry point, server bootstrap
├── db/
│   └── database.js            # sql.js init, schema, query helpers
├── models/
│   ├── Brand.js               # Brand model + status transition logic
│   └── Note.js                # Note model
├── controllers/
│   └── brandController.js     # Request handlers
├── middleware/
│   └── validate.js            # Input validation middleware
├── routes/
│   └── brands.js              # Route definitions
└── test.js                    # Full API test suite (34 assertions)
```

---

## API Reference

### POST `/api/brands` — Create Brand

**Request:**
```json
{
  "brand_name": "GlowSkin",
  "founder_name": "Ankit Sharma",
  "category": "Skincare",
  "monthly_revenue": 500000,
  "website": "https://example.com"
}
```

**Rules:**
- `brand_name`, `founder_name`, `category` → required
- `monthly_revenue` → must be ≥ 0 (defaults to 0)
- `website` → optional
- Default `status` = `SUBMITTED`
- `created_at` auto-set

**Response:** `201 Created` with full brand object

---

### GET `/api/brands` — List Brands

**Query params:**
- `?status=UNDER_REVIEW`
- `?category=Fashion`
- Can combine both

**Response:** `200 OK` — array of brand objects

---

### GET `/api/brands/summary` — Pipeline Dashboard

**Response:**
```json
{
  "total": 100,
  "submitted": 30,
  "under_review": 25,
  "shortlisted": 20,
  "accepted": 15,
  "rejected": 10
}
```

---

### GET `/api/brands/:id` — Single Brand + Notes

**Response:**
```json
{
  "id": 1,
  "brand_name": "GlowSkin",
  "status": "UNDER_REVIEW",
  "notes": [
    { "id": 1, "note": "Strong traction", "created_at": "..." }
  ]
}
```

Returns `404` if brand not found.

---

### PATCH `/api/brands/:id/status` — Update Status

**Request:**
```json
{ "status": "UNDER_REVIEW" }
```

**Status Flow (strictly enforced):**
```
SUBMITTED → UNDER_REVIEW → SHORTLISTED → ACCEPTED
                                       ↘ REJECTED
```

**Rules enforced:**
- Cannot skip steps (`SUBMITTED → SHORTLISTED` ❌)
- Cannot go backward (`UNDER_REVIEW → SUBMITTED` ❌)
- `ACCEPTED` and `REJECTED` are terminal — no further changes allowed

**Error response (422):**
```json
{
  "error": "Invalid status transition",
  "current": "SUBMITTED",
  "attempted": "SHORTLISTED",
  "hint": "Valid next statuses from 'SUBMITTED': UNDER_REVIEW"
}
```

---

### POST `/api/brands/:id/notes` — Add Note

**Request:**
```json
{ "note": "Good Instagram engagement" }
```

**Rules:**
- `note` cannot be empty
- Brand must exist (404 otherwise)

**Response:** `201 Created` with note object

---

## Status Codes

| Code | Meaning |
|------|---------|
| 200  | OK |
| 201  | Created |
| 400  | Validation error (missing fields, bad values) |
| 404  | Brand not found |
| 422  | Invalid status transition |
| 500  | Internal server error |

---

## Database Schema

### `brands`
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | Auto-increment |
| brand_name | TEXT | Required |
| founder_name | TEXT | Required |
| category | TEXT | Required |
| monthly_revenue | REAL | Default 0 |
| website | TEXT | Optional |
| status | TEXT | Default `SUBMITTED` |
| created_at | TEXT | Auto-set |
| updated_at | TEXT | Auto-updated |

### `notes`
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | Auto-increment |
| brand_id | INTEGER FK | References brands(id) |
| note | TEXT | Required, non-empty |
| created_at | TEXT | Auto-set |
