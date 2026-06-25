import { pgTable, serial, text, numeric, date, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const orderStatusEnum = ["pending", "purchased", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof orderStatusEnum)[number];

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  shopName: text("shop_name").notNull(),
  phone: text("phone").notNull(),
  items: jsonb("items").notNull(),
  total: numeric("total", { precision: 10, scale: 2 }).notNull(),
  deliveryDate: date("delivery_date", { mode: "string" }).notNull(),
  status: text("status").notNull().default("pending"),
  orderDate: timestamp("order_date", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, orderDate: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;
