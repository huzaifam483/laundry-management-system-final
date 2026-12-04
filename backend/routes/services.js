const express = require("express");
const { z } = require("zod");
const db = require("../db");
const { verifyToken, allowRoles } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { getPaging } = require("../utils/paging");

const router = express.Router();

const serviceSchema = z.object({
  name: z.string().trim().min(2, "Service name must be at least 2 characters").max(100),
  price: z.coerce.number({ invalid_type_error: "Price must be a number" })
    .positive("Price must be greater than 0")
    .max(1000000),
});

const SORTS = {
  newest: "id DESC",
  name_asc: "name ASC",
  price_low: "price ASC",
  price_high: "price DESC",
};

// PUBLIC: the storefront needs services without logging in
router.get("/", async (req, res) => {
  const { search = "", sort = "newest" } = req.query;
  const { page, limit, offset } = getPaging(req.query, 8);
  const orderBy = SORTS[sort] || SORTS.newest;

  const [rows, count] = await Promise.all([
    db.query(
      `SELECT * FROM services WHERE name ILIKE $1
       ORDER BY ${orderBy} LIMIT $2 OFFSET $3`,
      [`%${search}%`, limit, offset],
    ),
    db.query("SELECT COUNT(*) FROM services WHERE name ILIKE $1", [`%${search}%`]),
  ]);

  res.json({ services: rows.rows, total: Number(count.rows[0].count), page, limit });
});

router.post("/", verifyToken, allowRoles("admin"), validate(serviceSchema), async (req, res) => {
  try {
    const { name, price } = req.body;
    const result = await db.query(
      "INSERT INTO services (name, price) VALUES ($1, $2) RETURNING *",
      [name, price],
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "A service with this name already exists" });
    }
    throw error;
  }
});

router.put("/:id", verifyToken, allowRoles("admin"), validate(serviceSchema), async (req, res) => {
  try {
    const { name, price } = req.body;
    const result = await db.query(
      "UPDATE services SET name=$1, price=$2 WHERE id=$3 RETURNING *",
      [name, price, req.params.id],
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: "Service not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "A service with this name already exists" });
    }
    throw error;
  }
});

router.delete("/:id", verifyToken, allowRoles("admin"), async (req, res) => {
  try {
    await db.query("DELETE FROM services WHERE id=$1", [req.params.id]);
    res.json({ message: "Service deleted" });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(400).json({ message: "Cannot delete a service that is used by an order" });
    }
    throw error;
  }
});

module.exports = router;
