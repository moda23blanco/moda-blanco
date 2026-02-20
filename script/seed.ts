import { db } from "../server/db";
import { categories, products, inventory, users, orders, orderItems } from "@shared/schema";
import { eq } from "drizzle-orm";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function seed() {
  console.log("Seeding database for MODA BLANCO - Men's Clothing...");

  await db.delete(orderItems);
  await db.delete(orders);
  await db.delete(inventory);
  await db.delete(products);
  await db.delete(categories);

  const categoryData = [
    { name: "Suits & Blazers", slug: "suits-blazers", description: "Tailored suits and blazers" },
    { name: "Shirts", slug: "shirts", description: "Dress shirts and casual shirts" },
    { name: "Pants & Trousers", slug: "pants-trousers", description: "Chinos, trousers and jeans" },
    { name: "Outerwear", slug: "outerwear", description: "Coats, jackets and layers" },
    { name: "Knitwear", slug: "knitwear", description: "Sweaters and cardigans" },
    { name: "Accessories", slug: "accessories", description: "Belts, ties and more" }
  ];

  const insertedCategories = await db.insert(categories).values(categoryData).returning();
  console.log("Created categories");

  const catMap: Record<string, number> = {};
  insertedCategories.forEach(c => { catMap[c.slug] = c.id; });

  const productData = [
    {
      name: "Italian Wool Suit",
      description: "Impeccably tailored two-piece suit in premium Italian wool. Modern slim fit with natural shoulder construction.",
      price: "485000.00",
      sku: "SB-SUIT-001",
      categoryId: catMap["suits-blazers"],
      imageUrl: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800&q=80",
      isActive: true,
      stock: 15
    },
    {
      name: "Linen Blazer",
      description: "Relaxed-fit linen blazer. Perfect for summer evenings and smart casual occasions.",
      price: "195000.00",
      sku: "SB-BLZR-001",
      categoryId: catMap["suits-blazers"],
      imageUrl: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80",
      isActive: true,
      stock: 22
    },
    {
      name: "Velvet Dinner Jacket",
      description: "Luxurious velvet dinner jacket for black-tie events. Peak lapel with satin facing.",
      price: "350000.00",
      sku: "SB-DJKT-001",
      categoryId: catMap["suits-blazers"],
      imageUrl: "https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?w=800&q=80",
      isActive: true,
      stock: 8
    },
    {
      name: "Classic Oxford Shirt",
      description: "Crisp cotton oxford shirt with button-down collar. A wardrobe essential.",
      price: "45000.00",
      sku: "SH-OXF-001",
      categoryId: catMap["shirts"],
      imageUrl: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&q=80",
      isActive: true,
      stock: 65
    },
    {
      name: "French Cuff Dress Shirt",
      description: "Elegant dress shirt with French cuffs. Crafted from Egyptian cotton.",
      price: "72000.00",
      sku: "SH-FRC-001",
      categoryId: catMap["shirts"],
      imageUrl: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=800&q=80",
      isActive: true,
      stock: 40
    },
    {
      name: "Linen Camp Collar Shirt",
      description: "Relaxed linen shirt with camp collar. Perfect for resort and casual wear.",
      price: "58000.00",
      sku: "SH-LIN-001",
      categoryId: catMap["shirts"],
      imageUrl: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&q=80",
      isActive: true,
      stock: 35
    },
    {
      name: "Slim Fit Chinos",
      description: "Premium cotton chinos with a modern slim fit. Versatile style for any occasion.",
      price: "52000.00",
      sku: "PT-CHI-001",
      categoryId: catMap["pants-trousers"],
      imageUrl: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800&q=80",
      isActive: true,
      stock: 55
    },
    {
      name: "Tailored Wool Trousers",
      description: "Classic pleated trousers in fine wool. Perfect for the office or formal events.",
      price: "85000.00",
      sku: "PT-WOL-001",
      categoryId: catMap["pants-trousers"],
      imageUrl: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&q=80",
      isActive: true,
      stock: 30
    },
    {
      name: "Wool Overcoat",
      description: "Timeless wool overcoat with notch lapels. Refined elegance for cold weather.",
      price: "350000.00",
      sku: "OW-COAT-001",
      categoryId: catMap["outerwear"],
      imageUrl: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800&q=80",
      isActive: true,
      stock: 18
    },
    {
      name: "Leather Bomber Jacket",
      description: "Premium leather bomber with ribbed cuffs and hem. Rugged sophistication.",
      price: "420000.00",
      sku: "OW-BOMB-001",
      categoryId: catMap["outerwear"],
      imageUrl: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&q=80",
      isActive: true,
      stock: 12
    },
    {
      name: "Cashmere Crewneck",
      description: "Ultra-soft cashmere sweater in a classic crewneck style. Lightweight luxury.",
      price: "165000.00",
      sku: "KN-CASH-001",
      categoryId: catMap["knitwear"],
      imageUrl: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&q=80",
      isActive: true,
      stock: 25
    },
    {
      name: "Merino Wool Cardigan",
      description: "Fine merino wool cardigan with horn buttons. Effortless layering piece.",
      price: "125000.00",
      sku: "KN-CARD-001",
      categoryId: catMap["knitwear"],
      imageUrl: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&q=80",
      isActive: true,
      stock: 20
    },
    {
      name: "Italian Leather Belt",
      description: "Hand-stitched leather belt with polished brass buckle. Timeless craftsmanship.",
      price: "38000.00",
      sku: "AC-BELT-001",
      categoryId: catMap["accessories"],
      imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80",
      isActive: true,
      stock: 45
    },
    {
      name: "Silk Tie",
      description: "Hand-finished silk tie in classic patterns. The perfect finishing touch.",
      price: "28000.00",
      sku: "AC-TIE-001",
      categoryId: catMap["accessories"],
      imageUrl: "https://images.unsplash.com/photo-1589756823695-278bc923f962?w=800&q=80",
      isActive: true,
      stock: 60
    },
    {
      name: "Leather Briefcase",
      description: "Full-grain leather briefcase with brass hardware. Professional elegance.",
      price: "280000.00",
      sku: "AC-BRIEF-001",
      categoryId: catMap["accessories"],
      imageUrl: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80",
      isActive: true,
      stock: 10
    }
  ];

  for (const prod of productData) {
    const { stock, ...productValues } = prod;
    const [newProduct] = await db.insert(products).values(productValues).returning();
    await db.insert(inventory).values({
      productId: newProduct.id,
      quantity: stock,
      reserved: 0
    });
    console.log(`Created product: ${prod.name}`);
  }

  const [existingAdmin] = await db.select().from(users).where(eq(users.username, "admin"));
  let adminId: number;
  
  if (!existingAdmin) {
    const hashedPassword = await hashPassword("ModaBlanco@2025!");
    const [newAdmin] = await db.insert(users).values({
      username: "admin",
      password: hashedPassword,
      role: "admin"
    }).returning();
    adminId = newAdmin.id;
    console.log("Admin user created.");
  } else {
    adminId = existingAdmin.id;
  }

  const allProducts = await db.select().from(products);
  const statuses: Array<"pending" | "processing" | "shipped" | "delivered" | "cancelled"> = ["pending", "processing", "shipped", "delivered", "cancelled"];
  
  for (let i = 0; i < 25; i++) {
    const randomProducts = allProducts.sort(() => 0.5 - Math.random()).slice(0, Math.floor(Math.random() * 3) + 1);
    const orderTotal = randomProducts.reduce((sum, p) => sum + parseFloat(p.price) * (Math.floor(Math.random() * 2) + 1), 0);
    const daysAgo = Math.floor(Math.random() * 30);
    const orderDate = new Date();
    orderDate.setDate(orderDate.getDate() - daysAgo);
    
    const [order] = await db.insert(orders).values({
      userId: adminId,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      total: orderTotal.toFixed(2),
      shippingAddress: "15 Awolowo Road, Ikoyi, Lagos",
      createdAt: orderDate
    }).returning();

    for (const prod of randomProducts) {
      const qty = Math.floor(Math.random() * 2) + 1;
      await db.insert(orderItems).values({
        orderId: order.id,
        productId: prod.id,
        quantity: qty,
        priceAtPurchase: prod.price
      });
    }
  }
  console.log("Created 25 sample orders for analytics");

  console.log("Seeding complete for MODA BLANCO - Men's Clothing!");
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
