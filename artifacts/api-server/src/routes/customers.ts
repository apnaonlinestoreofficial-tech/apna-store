import { Router, type IRouter } from "express";
import { db, customersTable } from "@workspace/db";
import { GetCustomersResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/customers", async (req, res): Promise<void> => {
  if (!(req.session as any)?.isAdmin) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  const rows = await db.select().from(customersTable).orderBy(customersTable.createdAt);

  res.json(
    GetCustomersResponse.parse(
      rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
    )
  );
});

export default router;
