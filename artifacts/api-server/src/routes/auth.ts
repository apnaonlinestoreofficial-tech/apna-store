import { Router, type IRouter } from "express";
import { db, customersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  LoginBody,
  RegisterBody,
  GetMeResponse,
  LoginResponse,
  RegisterResponse,
} from "@workspace/api-zod";

const ADMIN_PHONE = "923001234567";
const ADMIN_SHOP = "admin";

const router: IRouter = Router();

router.post("/auth/admin-login", async (req, res): Promise<void> => {
  const { username, password } = req.body ?? {};
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    res.status(503).json({ error: "Admin password not configured. Please set ADMIN_PASSWORD in environment secrets." });
    return;
  }

  if (!username || !password || username.trim() !== ADMIN_SHOP || password !== adminPassword) {
    res.status(401).json({ error: "Invalid admin credentials" });
    return;
  }

  const adminCustomer = {
    id: 0,
    shopName: ADMIN_SHOP,
    phone: ADMIN_PHONE,
    createdAt: new Date().toISOString(),
  };
  (req.session as any).customerId = 0;
  (req.session as any).isAdmin = true;
  (req.session as any).shopName = ADMIN_SHOP;
  (req.session as any).phone = ADMIN_PHONE;
  res.json(LoginResponse.parse({ customer: adminCustomer }));
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { shopName, phone } = parsed.data;

  if (phone === ADMIN_PHONE && shopName === ADMIN_SHOP) {
    res.status(401).json({ error: "Invalid shop name or phone number" });
    return;
  }

  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.phone, phone));

  if (!customer || customer.shopName !== shopName) {
    res.status(401).json({ error: "Invalid shop name or phone number" });
    return;
  }

  (req.session as any).customerId = customer.id;
  (req.session as any).isAdmin = false;
  (req.session as any).shopName = customer.shopName;
  (req.session as any).phone = customer.phone;

  res.json(LoginResponse.parse({ customer: { ...customer, createdAt: customer.createdAt.toISOString() } }));
});

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { shopName, phone } = parsed.data;

  const existing = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.phone, phone));

  if (existing.length > 0) {
    res.status(409).json({ error: "Phone number already registered" });
    return;
  }

  const existingShop = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.shopName, shopName));

  if (existingShop.length > 0) {
    res.status(409).json({ error: "Shop name already taken" });
    return;
  }

  const [customer] = await db
    .insert(customersTable)
    .values({ shopName, phone })
    .returning();

  (req.session as any).customerId = customer.id;
  (req.session as any).isAdmin = false;
  (req.session as any).shopName = customer.shopName;
  (req.session as any).phone = customer.phone;

  res.status(201).json(RegisterResponse.parse({ customer: { ...customer, createdAt: customer.createdAt.toISOString() } }));
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const sess = req.session as any;
  if (sess.customerId === undefined && sess.customerId !== 0) {
    res.json(GetMeResponse.parse({ authenticated: false }));
    return;
  }

  if (sess.isAdmin) {
    res.json(
      GetMeResponse.parse({
        authenticated: true,
        isAdmin: true,
        customer: {
          id: 0,
          shopName: ADMIN_SHOP,
          phone: ADMIN_PHONE,
          createdAt: new Date().toISOString(),
        },
      })
    );
    return;
  }

  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, sess.customerId));

  if (!customer) {
    res.status(401).json({ authenticated: false });
    return;
  }

  res.json(
    GetMeResponse.parse({
      authenticated: true,
      isAdmin: false,
      customer: { ...customer, createdAt: customer.createdAt.toISOString() },
    })
  );
});

export default router;
