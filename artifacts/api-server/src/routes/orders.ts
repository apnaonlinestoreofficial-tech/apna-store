import { Router, type IRouter } from "express";
import { db, ordersTable, productsTable } from "@workspace/db";
import { eq, and, sql, type SQL } from "drizzle-orm";
import {
  CreateOrderBody,
  UpdateOrderStatusBody,
  UpdateOrderStatusParams,
  GetOrderParams,
  DeleteOrderParams,
  CancelOrderParams,
  GetOrdersQueryParams,
  GetOrdersResponse,
  CreateOrderResponse,
  GetMyOrdersResponse,
  GetOrderResponse,
  UpdateOrderStatusResponse,
  CancelOrderResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function requireAuth(req: any, res: any): boolean {
  const sess = req.session as any;
  if (!sess || (sess.customerId === undefined && !sess.isAdmin)) {
    res.status(401).json({ error: "Not authenticated" });
    return false;
  }
  return true;
}

function requireAdmin(req: any, res: any): boolean {
  if (!(req.session as any)?.isAdmin) {
    res.status(403).json({ error: "Admin access required" });
    return false;
  }
  return true;
}

function toOrder(row: any) {
  return {
    id: row.id,
    shopName: row.shopName,
    phone: row.phone,
    items: row.items as any,
    total: parseFloat(row.total),
    deliveryDate: row.deliveryDate,
    status: row.status,
    orderDate: row.orderDate instanceof Date ? row.orderDate.toISOString() : row.orderDate,
  };
}

router.get("/orders", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const parsed = GetOrdersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { status } = parsed.data;
  const conditions: SQL[] = [];
  if (status) {
    conditions.push(eq(ordersTable.status, status));
  }

  const rows =
    conditions.length > 0
      ? await db.select().from(ordersTable).where(and(...conditions)).orderBy(ordersTable.orderDate)
      : await db.select().from(ordersTable).orderBy(ordersTable.orderDate);

  res.json(GetOrdersResponse.parse(rows.map(toOrder)));
});

router.get("/orders/my", async (req, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const sess = req.session as any;
  const rows = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.phone, sess.phone))
    .orderBy(ordersTable.orderDate);

  res.json(GetMyOrdersResponse.parse(rows.map(toOrder)));
});

router.post("/orders", async (req, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const sess = req.session as any;
  const items = parsed.data.items;

  if (!items || items.length === 0) {
    res.status(400).json({ error: "Order must have at least one item" });
    return;
  }

  const total = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);

  const today = new Date();
  const deliveryDate = new Date(today);
  deliveryDate.setDate(today.getDate() + 2);
  const deliveryDateStr = deliveryDate.toISOString().split("T")[0];

  const [order] = await db
    .insert(ordersTable)
    .values({
      shopName: sess.shopName,
      phone: sess.phone,
      items: items as any,
      total: total.toFixed(2),
      deliveryDate: deliveryDateStr,
      status: "pending",
    })
    .returning();

  res.status(201).json(CreateOrderResponse.parse(toOrder(order)));
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const sess = req.session as any;
  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, params.data.id));

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  if (!sess.isAdmin && order.phone !== sess.phone) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  res.json(GetOrderResponse.parse(toOrder(order)));
});

router.delete("/orders/:id", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = DeleteOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db
    .delete(ordersTable)
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.sendStatus(204);
});

router.patch("/orders/:id/status", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = UpdateOrderStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .update(ordersTable)
    .set({ status: parsed.data.status })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(UpdateOrderStatusResponse.parse(toOrder(order)));
});

router.post("/orders/:id/cancel", async (req, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const params = CancelOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const sess = req.session as any;
  const [existing] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  if (!sess.isAdmin && existing.phone !== sess.phone) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  if (existing.status !== "pending") {
    res.status(400).json({ error: "Only pending orders can be cancelled" });
    return;
  }

  const [order] = await db
    .update(ordersTable)
    .set({ status: "cancelled" })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  res.json(CancelOrderResponse.parse(toOrder(order)));
});

export default router;
