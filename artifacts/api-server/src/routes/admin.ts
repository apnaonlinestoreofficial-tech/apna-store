import { Router, type IRouter } from "express";
import { db, ordersTable, customersTable, productsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  GetAdminStatsResponse,
  GetPurchaseListResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/admin/stats", async (req, res): Promise<void> => {
  if (!(req.session as any)?.isAdmin) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [todaySalesRow] = await db
    .select({ total: sql<string>`coalesce(sum(${ordersTable.total}), 0)` })
    .from(ordersTable)
    .where(
      sql`${ordersTable.orderDate} >= ${todayStart} AND ${ordersTable.status} != 'cancelled'`
    );

  const [pendingRow] = await db
    .select({ count: sql<string>`count(*)` })
    .from(ordersTable)
    .where(eq(ordersTable.status, "pending"));

  const [customersRow] = await db
    .select({ count: sql<string>`count(*)` })
    .from(customersTable);

  const [productsRow] = await db
    .select({ count: sql<string>`count(*)` })
    .from(productsTable);

  res.json(
    GetAdminStatsResponse.parse({
      todaySales: parseFloat(todaySalesRow?.total ?? "0"),
      pendingOrdersCount: parseInt(pendingRow?.count ?? "0", 10),
      totalCustomers: parseInt(customersRow?.count ?? "0", 10),
      totalProducts: parseInt(productsRow?.count ?? "0", 10),
    })
  );
});

router.get("/admin/purchase-list", async (req, res): Promise<void> => {
  if (!(req.session as any)?.isAdmin) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  const pendingOrders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.status, "pending"));

  const aggregated: Record<string, { productName: string; totalQuantity: number; totalValue: number }> = {};

  for (const order of pendingOrders) {
    const items = order.items as Array<{ productId: number; name: string; price: number; quantity: number }>;
    for (const item of items) {
      if (!aggregated[item.name]) {
        aggregated[item.name] = { productName: item.name, totalQuantity: 0, totalValue: 0 };
      }
      aggregated[item.name].totalQuantity += item.quantity;
      aggregated[item.name].totalValue += item.price * item.quantity;
    }
  }

  res.json(GetPurchaseListResponse.parse(Object.values(aggregated)));
});

export default router;
