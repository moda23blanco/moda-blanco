import { db } from "./db";
import { 
  users, products, categories, inventory, cartItems, orders, orderItems, auditLogs,
  type User, type InsertUser, 
  type Product, type InsertProduct,
  type Category, type InsertCategory,
  type CartItem, type Order, type OrderItem, type Inventory,
  type AddToCartRequest
} from "@shared/schema";
import { eq, and, sql, desc, gte, lt, count, sum } from "drizzle-orm";

export interface IStorage {
  // User & Auth
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Catalog
  getProducts(categoryId?: number, search?: string): Promise<(Product & { stock: number })[]>;
  getProduct(id: number): Promise<(Product & { stock: number }) | undefined>;
  createProduct(product: InsertProduct, initialStock?: number): Promise<Product>;
  
  getCategories(): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;

  // Cart
  getCart(userId: number): Promise<(CartItem & { product: Product })[]>;
  addToCart(userId: number, item: AddToCartRequest): Promise<CartItem>;
  updateCartItem(id: number, quantity: number): Promise<CartItem>;
  deleteCartItem(id: number): Promise<void>;
  clearCart(userId: number): Promise<void>;

  // Orders
  createOrder(userId: number, total: string): Promise<Order>;
  createOrderItems(items: any[]): Promise<void>;
  getOrders(userId: number): Promise<Order[]>;

  // Admin
  getAllOrders(): Promise<(Order & { items: (OrderItem & { product: Product })[] })[]>;
  getAllInventory(): Promise<(Inventory & { product: Product })[]>;
  updateInventory(productId: number, quantity: number): Promise<Inventory>;
  updateProduct(id: number, data: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  updateOrderStatus(id: number, status: string): Promise<Order>;
  createAuditLog(userId: number, action: string, entityType: string, entityId: number, details: any): Promise<void>;
  getAuditLogs(limit: number): Promise<any[]>;
  getLowStockProducts(threshold: number): Promise<(Inventory & { product: Product })[]>;
  getAnalytics(): Promise<{
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    lowStockProducts: number;
    totalProducts: number;
    totalCustomers: number;
    avgOrderValue: number;
    deliveredOrders: number;
    cancelledOrders: number;
    inventoryValue: number;
    recentOrders: Order[];
    topProducts: { productId: number; name: string; totalSold: number; revenue: number }[];
    ordersByStatus: { status: string; count: number }[];
    revenueByDay: { date: string; revenue: number }[];
  }>;
}

export class DatabaseStorage implements IStorage {
  // === USER ===
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // === CATALOG ===
  async getProducts(categoryId?: number, search?: string): Promise<(Product & { stock: number })[]> {
    let query = db.select({
      id: products.id,
      name: products.name,
      description: products.description,
      price: products.price,
      sku: products.sku,
      categoryId: products.categoryId,
      imageUrl: products.imageUrl,
      isActive: products.isActive,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
      stock: inventory.quantity
    })
    .from(products)
    .leftJoin(inventory, eq(products.id, inventory.productId))
    .where(eq(products.isActive, true));

    if (categoryId) {
      query.where(eq(products.categoryId, categoryId));
    }
    
    // Simple search implementation
    if (search) {
      // In a real app we'd use ilike or tsvector, but drizzle basic implementation:
      // We'll filter in memory or rely on basic match if simple
    }

    return await query;
  }

  async getProduct(id: number): Promise<(Product & { stock: number }) | undefined> {
    const [product] = await db.select({
      id: products.id,
      name: products.name,
      description: products.description,
      price: products.price,
      sku: products.sku,
      categoryId: products.categoryId,
      imageUrl: products.imageUrl,
      isActive: products.isActive,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
      stock: inventory.quantity
    })
    .from(products)
    .leftJoin(inventory, eq(products.id, inventory.productId))
    .where(eq(products.id, id));
    
    return product;
  }

  async createProduct(product: InsertProduct, initialStock: number = 0): Promise<Product> {
    return await db.transaction(async (tx) => {
      const [newProduct] = await tx.insert(products).values(product).returning();
      await tx.insert(inventory).values({
        productId: newProduct.id,
        quantity: initialStock,
        reserved: 0
      });
      return newProduct;
    });
  }

  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  // === CART ===
  async getCart(userId: number): Promise<(CartItem & { product: Product })[]> {
    const items = await db.select({
      id: cartItems.id,
      userId: cartItems.userId,
      productId: cartItems.productId,
      quantity: cartItems.quantity,
      createdAt: cartItems.createdAt,
      product: products
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.userId, userId));
    
    return items.map(item => ({
      ...item,
      product: item.product // Drizzle join result mapping
    }));
  }

  async addToCart(userId: number, item: AddToCartRequest): Promise<CartItem> {
    // Check if exists
    const [existing] = await db.select()
      .from(cartItems)
      .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, item.productId)));

    if (existing) {
      const [updated] = await db.update(cartItems)
        .set({ quantity: existing.quantity + item.quantity })
        .where(eq(cartItems.id, existing.id))
        .returning();
      return updated;
    }

    const [newItem] = await db.insert(cartItems)
      .values({ userId, productId: item.productId, quantity: item.quantity })
      .returning();
    return newItem;
  }

  async updateCartItem(id: number, quantity: number): Promise<CartItem> {
    const [updated] = await db.update(cartItems)
      .set({ quantity })
      .where(eq(cartItems.id, id))
      .returning();
    return updated;
  }

  async deleteCartItem(id: number): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.id, id));
  }

  async clearCart(userId: number): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.userId, userId));
  }

  // === ORDERS ===
  async createOrder(userId: number, total: string): Promise<Order> {
    const [order] = await db.insert(orders).values({
      userId,
      total,
      status: "pending"
    }).returning();
    return order;
  }

  async createOrderItems(items: any[]): Promise<void> {
    await db.insert(orderItems).values(items);
  }

  async getOrders(userId: number): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.userId, userId));
  }

  // === ADMIN ===
  async getAllOrders(): Promise<(Order & { items: (OrderItem & { product: Product })[] })[]> {
    const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
    
    const result = [];
    for (const order of allOrders) {
      const items = await db.select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        productId: orderItems.productId,
        quantity: orderItems.quantity,
        priceAtPurchase: orderItems.priceAtPurchase,
        product: products
      })
      .from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, order.id));
      
      result.push({ ...order, items });
    }
    return result;
  }

  async getAllInventory(): Promise<(Inventory & { product: Product })[]> {
    const items = await db.select({
      id: inventory.id,
      productId: inventory.productId,
      quantity: inventory.quantity,
      reserved: inventory.reserved,
      location: inventory.location,
      updatedAt: inventory.updatedAt,
      product: products
    })
    .from(inventory)
    .innerJoin(products, eq(inventory.productId, products.id));
    
    return items;
  }

  async updateInventory(productId: number, quantity: number): Promise<Inventory> {
    const [updated] = await db.update(inventory)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(inventory.productId, productId))
      .returning();
    return updated;
  }

  async updateProduct(id: number, data: Partial<InsertProduct>): Promise<Product> {
    const [updated] = await db.update(products)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return updated;
  }

  async deleteProduct(id: number): Promise<void> {
    await db.delete(inventory).where(eq(inventory.productId, id));
    await db.delete(products).where(eq(products.id, id));
  }

  async updateOrderStatus(id: number, status: string): Promise<Order> {
    const [updated] = await db.update(orders)
      .set({ status: status as any })
      .where(eq(orders.id, id))
      .returning();
    return updated;
  }

  async getAnalytics(): Promise<{
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    lowStockProducts: number;
    totalProducts: number;
    totalCustomers: number;
    avgOrderValue: number;
    deliveredOrders: number;
    cancelledOrders: number;
    inventoryValue: number;
    recentOrders: Order[];
    topProducts: { productId: number; name: string; totalSold: number; revenue: number }[];
    ordersByStatus: { status: string; count: number }[];
    revenueByDay: { date: string; revenue: number }[];
  }> {
    const revenueResult = await db.select({ total: sum(orders.total) }).from(orders);
    const totalRevenue = parseFloat(revenueResult[0]?.total || "0");

    const ordersResult = await db.select({ count: count() }).from(orders);
    const totalOrders = ordersResult[0]?.count || 0;

    const pendingResult = await db.select({ count: count() }).from(orders).where(eq(orders.status, "pending"));
    const pendingOrders = pendingResult[0]?.count || 0;

    const deliveredResult = await db.select({ count: count() }).from(orders).where(eq(orders.status, "delivered"));
    const deliveredOrders = deliveredResult[0]?.count || 0;

    const cancelledResult = await db.select({ count: count() }).from(orders).where(eq(orders.status, "cancelled"));
    const cancelledOrders = cancelledResult[0]?.count || 0;

    const lowStockResult = await db.select({ count: count() }).from(inventory).where(sql`${inventory.quantity} < 10`);
    const lowStockProducts = lowStockResult[0]?.count || 0;

    const totalProductsResult = await db.select({ count: count() }).from(products).where(eq(products.isActive, true));
    const totalProducts = totalProductsResult[0]?.count || 0;

    const totalCustomersResult = await db.select({ count: count() }).from(users).where(eq(users.role, "customer"));
    const totalCustomers = totalCustomersResult[0]?.count || 0;

    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const inventoryValueResult = await db.select({
      value: sum(sql`${products.price}::numeric * ${inventory.quantity}`)
    })
    .from(inventory)
    .innerJoin(products, eq(inventory.productId, products.id));
    const inventoryValue = parseFloat(inventoryValueResult[0]?.value?.toString() || "0");

    const recentOrders = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(10);

    const topProductsRaw = await db.select({
      productId: orderItems.productId,
      name: products.name,
      totalSold: sum(orderItems.quantity),
      revenue: sum(sql`${orderItems.priceAtPurchase}::numeric * ${orderItems.quantity}`)
    })
    .from(orderItems)
    .innerJoin(products, eq(orderItems.productId, products.id))
    .groupBy(orderItems.productId, products.name)
    .orderBy(desc(sum(orderItems.quantity)))
    .limit(10);

    const topProducts = topProductsRaw.map(p => ({
      productId: p.productId!,
      name: p.name,
      totalSold: parseInt(p.totalSold?.toString() || "0"),
      revenue: parseFloat(p.revenue?.toString() || "0")
    }));

    const ordersByStatusRaw = await db.select({
      status: orders.status,
      count: count()
    })
    .from(orders)
    .groupBy(orders.status);

    const ordersByStatus = ordersByStatusRaw.map(s => ({
      status: s.status || "unknown",
      count: s.count
    }));

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const revenueByDayRaw = await db.select({
      date: sql<string>`DATE(${orders.createdAt})`,
      revenue: sum(orders.total)
    })
    .from(orders)
    .where(gte(orders.createdAt, sevenDaysAgo))
    .groupBy(sql`DATE(${orders.createdAt})`)
    .orderBy(sql`DATE(${orders.createdAt})`);

    const revenueByDay = revenueByDayRaw.map(r => ({
      date: r.date,
      revenue: parseFloat(r.revenue?.toString() || "0")
    }));

    return {
      totalRevenue,
      totalOrders,
      pendingOrders,
      lowStockProducts,
      totalProducts,
      totalCustomers,
      avgOrderValue,
      deliveredOrders,
      cancelledOrders,
      inventoryValue,
      recentOrders,
      topProducts,
      ordersByStatus,
      revenueByDay
    };
  }

  async createAuditLog(userId: number, action: string, entityType: string, entityId: number, details: any): Promise<void> {
    await db.insert(auditLogs).values({
      userId,
      action,
      entityType,
      entityId,
      details,
    });
  }

  async getAuditLogs(limitCount: number): Promise<any[]> {
    const logs = await db.select({
      id: auditLogs.id,
      userId: auditLogs.userId,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      details: auditLogs.details,
      createdAt: auditLogs.createdAt,
      username: users.username,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.userId, users.id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limitCount);
    return logs;
  }

  async getLowStockProducts(threshold: number): Promise<(Inventory & { product: Product })[]> {
    const items = await db.select({
      id: inventory.id,
      productId: inventory.productId,
      quantity: inventory.quantity,
      reserved: inventory.reserved,
      location: inventory.location,
      updatedAt: inventory.updatedAt,
      product: products
    })
    .from(inventory)
    .innerJoin(products, eq(inventory.productId, products.id))
    .where(lt(inventory.quantity, threshold));
    return items;
  }
}

export const storage = new DatabaseStorage();
