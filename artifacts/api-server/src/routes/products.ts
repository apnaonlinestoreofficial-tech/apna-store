import { Router, type IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, ilike, and, type SQL } from "drizzle-orm";
import {
  CreateProductBody,
  UpdateProductBody,
  UpdateProductParams,
  DeleteProductParams,
  ToggleProductAvailabilityParams,
  GetProductsQueryParams,
  GetProductsResponse,
  CreateProductResponse,
  UpdateProductResponse,
  ToggleProductAvailabilityResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function requireAdmin(req: any, res: any): boolean {
  if (!(req.session as any)?.isAdmin) {
    res.status(403).json({ error: "Admin access required" });
    return false;
  }
  return true;
}

function toProduct(row: any) {
  return {
    id: row.id,
    name: row.name,
    price: parseFloat(row.price),
    category: row.category,
    imagePath: row.imagePath ?? null,
    available: row.available,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
  };
}

router.get("/products/categories", async (_req, res): Promise<void> => {
  const rows = await db.selectDistinct({ category: productsTable.category }).from(productsTable);
  res.json(rows.map((r) => r.category).filter(Boolean));
});

router.get("/products", async (req, res): Promise<void> => {
  const parsed = GetProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { search, category, available } = parsed.data;
  const conditions: SQL[] = [];

  if (search) {
    conditions.push(ilike(productsTable.name, `%${search}%`));
  }
  if (category) {
    conditions.push(eq(productsTable.category, category));
  }
  if (available !== undefined) {
    conditions.push(eq(productsTable.available, available));
  }

  const rows =
    conditions.length > 0
      ? await db.select().from(productsTable).where(and(...conditions))
      : await db.select().from(productsTable);

  res.json(GetProductsResponse.parse(rows.map(toProduct)));
});

router.post("/products", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db.insert(productsTable).values({
    ...parsed.data,
    price: String(parsed.data.price),
  }).returning();
  res.status(201).json(CreateProductResponse.parse(toProduct(product)));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (updateData.price !== undefined) {
    updateData.price = String(updateData.price);
  }
  const [product] = await db
    .update(productsTable)
    .set(updateData as any)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(UpdateProductResponse.parse(toProduct(product)));
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db
    .delete(productsTable)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.sendStatus(204);
});

router.patch("/products/:id/availability", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = ToggleProductAvailabilityParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const [product] = await db
    .update(productsTable)
    .set({ available: !existing.available })
    .where(eq(productsTable.id, params.data.id))
    .returning();

  res.json(ToggleProductAvailabilityResponse.parse(toProduct(product)));
});

export default router;
