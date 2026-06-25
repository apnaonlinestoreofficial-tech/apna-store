import { db, productsTable, customersTable, ordersTable } from "@workspace/db";

async function seed() {
  console.log("Seeding database...");

  await db.delete(ordersTable);
  await db.delete(customersTable);
  await db.delete(productsTable);

  const products = await db.insert(productsTable).values([
    { name: "Basmati Rice 25kg", price: "3500", category: "Grains & Flour", available: true },
    { name: "Wheat Flour 20kg", price: "2200", category: "Grains & Flour", available: true },
    { name: "Sugar 50kg", price: "6500", category: "Sugar & Salt", available: true },
    { name: "Salt 10kg", price: "450", category: "Sugar & Salt", available: true },
    { name: "Cooking Oil 16L", price: "5800", category: "Oils & Ghee", available: true },
    { name: "Desi Ghee 1kg", price: "1800", category: "Oils & Ghee", available: true },
    { name: "Palm Oil 15L", price: "4200", category: "Oils & Ghee", available: true },
    { name: "Tea Leaves 1kg", price: "1200", category: "Tea & Coffee", available: true },
    { name: "Green Tea 500g", price: "850", category: "Tea & Coffee", available: true },
    { name: "Red Lentils 10kg", price: "1600", category: "Pulses & Beans", available: true },
    { name: "Black Chickpeas 10kg", price: "2100", category: "Pulses & Beans", available: true },
    { name: "Moong Lentils 10kg", price: "2400", category: "Pulses & Beans", available: true },
    { name: "Tomato Ketchup 12pcs", price: "960", category: "Sauces & Spices", available: true },
    { name: "Chilli Powder 5kg", price: "1100", category: "Sauces & Spices", available: true },
    { name: "Turmeric 3kg", price: "780", category: "Sauces & Spices", available: true },
    { name: "Matchboxes 100pcs", price: "550", category: "Household", available: true },
    { name: "Dishwash Soap 50pcs", price: "900", category: "Household", available: true },
    { name: "Soap Bars 48pcs", price: "1440", category: "Household", available: true },
    { name: "Mineral Water 24pcs", price: "720", category: "Beverages", available: true },
    { name: "Soft Drink 24 cans", price: "1800", category: "Beverages", available: false },
  ]).returning();

  const customers = await db.insert(customersTable).values([
    { shopName: "Ahmed General Store", phone: "923001111111" },
    { shopName: "Khan Kiryana", phone: "923002222222" },
    { shopName: "Zafar Provisions", phone: "923003333333" },
  ]).returning();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 2);
  const deliveryDate = tomorrow.toISOString().split("T")[0];

  await db.insert(ordersTable).values([
    {
      shopName: customers[0].shopName,
      phone: customers[0].phone,
      items: [
        { productId: products[0].id, name: products[0].name, price: 3500, quantity: 2 },
        { productId: products[4].id, name: products[4].name, price: 5800, quantity: 1 },
      ],
      total: "13000.00",
      deliveryDate,
      status: "pending",
    },
    {
      shopName: customers[1].shopName,
      phone: customers[1].phone,
      items: [
        { productId: products[2].id, name: products[2].name, price: 6500, quantity: 1 },
        { productId: products[9].id, name: products[9].name, price: 1600, quantity: 3 },
      ],
      total: "11300.00",
      deliveryDate,
      status: "purchased",
    },
    {
      shopName: customers[2].shopName,
      phone: customers[2].phone,
      items: [
        { productId: products[7].id, name: products[7].name, price: 1200, quantity: 5 },
        { productId: products[15].id, name: products[15].name, price: 550, quantity: 10 },
      ],
      total: "11500.00",
      deliveryDate,
      status: "delivered",
    },
  ]);

  console.log(`Seeded ${products.length} products, ${customers.length} customers, 3 orders.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
