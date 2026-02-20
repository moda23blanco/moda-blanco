import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import sharp from "sharp";

// Configure multer for image uploads
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const multerStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: multerStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error("Only image files are allowed"));
  },
});

// Simple in-memory cache
const cache = new Map<string, { data: any; expiry: number }>();
function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry || Date.now() > entry.expiry) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}
function setCache(key: string, data: any, ttlMs: number = 60000) {
  cache.set(key, { data, expiry: Date.now() + ttlMs });
}
function invalidateCache(prefix: string) {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}

// Admin middleware
function requireAdmin(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Initialize Auth Module (Passport Strategy)
  setupAuth(app);

  // Serve uploaded images
  app.use("/uploads", (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
  }, express.static(uploadsDir));

  // === CATALOG ROUTES (with caching) ===
  app.get(api.products.list.path, async (req, res) => {
    const cached = getCached("products:all");
    if (cached) return res.json(cached);
    const products = await storage.getProducts();
    setCache("products:all", products, 60000);
    res.json(products);
  });

  app.get(api.products.get.path, async (req, res) => {
    const id = Number(req.params.id);
    const cacheKey = `products:${id}`;
    const cached = getCached(cacheKey);
    if (cached) return res.json(cached);
    const product = await storage.getProduct(id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    setCache(cacheKey, product, 60000);
    res.json(product);
  });

  app.post(api.products.create.path, requireAdmin, async (req, res) => {
    const input = api.products.create.input.parse(req.body);
    const product = await storage.createProduct(input, input.initialStock);
    invalidateCache("products:");
    res.status(201).json(product);
  });

  app.get(api.categories.list.path, async (req, res) => {
    const cached = getCached("categories:all");
    if (cached) return res.json(cached);
    const categories = await storage.getCategories();
    setCache("categories:all", categories, 300000);
    res.json(categories);
  });

  // === CART ROUTES (Protected) ===
  app.get(api.cart.get.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const cart = await storage.getCart(req.user.id);
    res.json(cart);
  });

  app.post(api.cart.add.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const input = api.cart.add.input.parse(req.body);
    const item = await storage.addToCart(req.user.id, input);
    res.json(item);
  });

  app.put(api.cart.update.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const input = api.cart.update.input.parse(req.body);
    const item = await storage.updateCartItem(Number(req.params.id), input.quantity);
    res.json(item);
  });

  app.delete(api.cart.delete.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.deleteCartItem(Number(req.params.id));
    res.sendStatus(200);
  });

  // === ORDER ROUTES ===
  app.post(api.orders.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const cart = await storage.getCart(req.user.id);
    if (cart.length === 0) return res.status(400).json({ message: "Cart is empty" });

    const total = cart.reduce((sum, item) => sum + (Number(item.product.price) * item.quantity), 0);
    const order = await storage.createOrder(req.user.id, total.toFixed(2));

    const orderItemsData = cart.map(item => ({
      orderId: order.id,
      productId: item.productId,
      quantity: item.quantity,
      priceAtPurchase: item.product.price
    }));
    await storage.createOrderItems(orderItemsData);
    await storage.clearCart(req.user.id);

    res.status(201).json(order);
  });

  app.get(api.orders.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const orders = await storage.getOrders(req.user.id);
    res.json(orders);
  });

  // === ADMIN ROUTES ===
  
  // Analytics
  app.get("/api/admin/analytics", requireAdmin, async (req, res) => {
    const analytics = await storage.getAnalytics();
    res.json(analytics);
  });

  // All Orders
  app.get("/api/admin/orders", requireAdmin, async (req, res) => {
    const orders = await storage.getAllOrders();
    res.json(orders);
  });

  // Update Order Status
  app.patch("/api/admin/orders/:id/status", requireAdmin, async (req, res) => {
    const { status } = req.body;
    if (!["pending", "processing", "shipped", "delivered", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const order = await storage.updateOrderStatus(Number(req.params.id), status);
    await storage.createAuditLog(req.user.id, "update_status", "order", Number(req.params.id), { status });
    res.json(order);
  });

  // Inventory
  app.get("/api/admin/inventory", requireAdmin, async (req, res) => {
    const inventory = await storage.getAllInventory();
    res.json(inventory);
  });

  app.patch("/api/admin/inventory/:productId", requireAdmin, async (req, res) => {
    const { quantity } = req.body;
    if (typeof quantity !== "number" || quantity < 0) {
      return res.status(400).json({ message: "Invalid quantity" });
    }
    const inv = await storage.updateInventory(Number(req.params.productId), quantity);
    await storage.createAuditLog(req.user.id, "update_stock", "inventory", Number(req.params.productId), { quantity });
    invalidateCache("products:");
    res.json(inv);
  });

  // Products Admin
  app.patch("/api/admin/products/:id", requireAdmin, async (req, res) => {
    const product = await storage.updateProduct(Number(req.params.id), req.body);
    await storage.createAuditLog(req.user.id, "update_product", "product", Number(req.params.id), req.body);
    invalidateCache("products:");
    res.json(product);
  });

  app.delete("/api/admin/products/:id", requireAdmin, async (req, res) => {
    await storage.createAuditLog(req.user.id, "delete_product", "product", Number(req.params.id), {});
    await storage.deleteProduct(Number(req.params.id));
    invalidateCache("products:");
    res.sendStatus(200);
  });

  // Audit Logs
  app.get("/api/admin/audit-logs", requireAdmin, async (req, res) => {
    const logs = await storage.getAuditLogs(50);
    res.json(logs);
  });

  // Low Stock Alerts
  app.get("/api/admin/low-stock", requireAdmin, async (req, res) => {
    const threshold = Number(req.query.threshold) || 10;
    const lowStock = await storage.getLowStockProducts(threshold);
    res.json(lowStock);
  });

  // Image Upload with compression
  app.post("/api/admin/upload", requireAdmin, upload.single("image"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    try {
      const optimizedFilename = `opt-${Date.now()}.webp`;
      const optimizedPath = path.join(uploadsDir, optimizedFilename);
      await sharp(req.file.path)
        .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(optimizedPath);
      fs.unlinkSync(req.file.path);
      const imageUrl = `/uploads/${optimizedFilename}`;
      res.json({ url: imageUrl });
    } catch (err) {
      const imageUrl = `/uploads/${req.file.filename}`;
      res.json({ url: imageUrl });
    }
  });

  return httpServer;
}
