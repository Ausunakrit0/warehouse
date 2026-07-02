const TOKEN = process.env.TURSO_AUTH_TOKEN;
if (!TOKEN) {
  console.error("TURSO_AUTH_TOKEN not set");
  process.exit(1);
}

const URL = "https://cangku-ausunakrit0.aws-ap-south-1.turso.io";

const stmts = [
  `CREATE TABLE "User" ("id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, "username" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "role" TEXT NOT NULL DEFAULT 'staff', "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE "Product" ("id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, "name" TEXT NOT NULL, "code" TEXT, "unit" TEXT NOT NULL, "unitPrice" REAL NOT NULL DEFAULT 0, "alertThreshold" REAL NOT NULL DEFAULT 0, "currentStock" REAL NOT NULL DEFAULT 0, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL)`,
  `CREATE TABLE "InboundRecord" ("id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, "productId" INTEGER NOT NULL, "quantity" REAL NOT NULL, "operatorId" INTEGER NOT NULL, "note" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "InboundRecord_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE, CONSTRAINT "InboundRecord_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE)`,
  `CREATE TABLE "OutboundRecord" ("id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, "productId" INTEGER NOT NULL, "quantity" REAL NOT NULL, "unitPrice" REAL NOT NULL, "totalPrice" REAL NOT NULL, "operatorId" INTEGER NOT NULL, "note" TEXT, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "OutboundRecord_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE, CONSTRAINT "OutboundRecord_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE)`,
  `CREATE UNIQUE INDEX "User_username_key" ON "User"("username")`,
];

fetch(URL, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${TOKEN}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ statements: stmts }),
})
  .then((r) => r.json())
  .then((results) => {
    if (!Array.isArray(results)) {
      console.error("Unexpected response:", results);
      process.exit(1);
    }
    results.forEach((r, i) => {
      if (r.error) console.error("ERROR stmt", i, ":", r.error.message);
      else console.log("OK stmt", i, ":", stmts[i].substring(0, 50) + "...");
    });
    console.log("Schema push complete!");
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
