const TOKEN = process.env.TURSO_AUTH_TOKEN;
if (!TOKEN) {
  console.error("TURSO_AUTH_TOKEN not set");
  process.exit(1);
}

const bcrypt = require("bcryptjs");
const hash = bcrypt.hashSync("admin123", 10);

const URL = "https://cangku-ausunakrit0.aws-ap-south-1.turso.io";

const sql = `INSERT INTO "User" ("username", "passwordHash", "role") VALUES ('admin', '${hash}', 'admin')`;

fetch(URL, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${TOKEN}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ statements: [sql] }),
})
  .then((r) => r.json())
  .then((results) => {
    if (results[0] && results[0].error) {
      console.error("Error:", results[0].error.message);
      process.exit(1);
    }
    console.log("Admin user created (admin / admin123)");
  })
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
