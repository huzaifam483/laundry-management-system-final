require("dotenv").config();

const db = require("./db");
const bcrypt = require("bcryptjs");

async function createUser(name, email, password, role) {
  const hash = await bcrypt.hash(password, 10);
  const result = await db.query(
    `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [name, email, hash, role],
  );
  return result.rows[0].id;
}

async function seed() {
  try {
    await createUser("Admin", "admin@laundry.com", "admin123", "admin");
    await createUser("Employee", "employee@laundry.com", "employee123", "employee");
    const customerUserId = await createUser("Demo Customer", "customer@laundry.com", "customer123", "customer");

    await db.query(
      `INSERT INTO customers (name, phone, address, user_id)
       VALUES ('Demo Customer', '03001234567', 'House 12, Street 4, Islamabad', $1)
       ON CONFLICT (user_id) DO NOTHING`,
      [customerUserId],
    );

    const services = [
      ["Washing", 100],
      ["Dry Cleaning", 250],
      ["Ironing", 50],
      ["Washing and Ironing", 150],
    ];

    for (const [name, price] of services) {
      await db.query(
        "INSERT INTO services (name, price) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING",
        [name, price],
      );
    }

    console.log("Seed complete.");
    console.log("  admin@laundry.com    / admin123");
    console.log("  employee@laundry.com / employee123");
    console.log("  customer@laundry.com / customer123");
  } catch (error) {
    console.error(error);
  } finally {
    await db.end();
  }
}

seed();
