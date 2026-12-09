import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const img = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;

const CATEGORIES: { name: string; slug: string; description: string; imageUrl: string }[] = [
  { name: 'Electronics', slug: 'electronics', description: 'Everyday tech and gadgets.', imageUrl: img('1498049794561-7780e7231661') },
  { name: 'Home and Kitchen', slug: 'home-and-kitchen', description: 'Cook, store and live better.', imageUrl: img('1556911220-bff31c812dba') },
  { name: 'Clothing', slug: 'clothing', description: 'Comfortable everyday wear.', imageUrl: img('1441986300917-64674bd600d8') },
  { name: 'Grocery and Daily Essentials', slug: 'grocery-and-daily-essentials', description: 'Staples for your home.', imageUrl: img('1542838132-92c53300491e') },
  { name: 'Personal Care', slug: 'personal-care', description: 'Daily hygiene and grooming.', imageUrl: img('1571781926291-c477ebfd024b') },
  { name: 'Stationery', slug: 'stationery', description: 'For study, work and planning.', imageUrl: img('1456735190827-d1262f71b8a3') },
  { name: 'Sports and Fitness', slug: 'sports-and-fitness', description: 'Move, train and stay active.', imageUrl: img('1517836357463-d25dfeac3438') },
  { name: 'Accessories', slug: 'accessories', description: 'Finish the look, carry the day.', imageUrl: img('1523275335684-37898b6baf30') },
];

// [name, categorySlug, brand, price, discountedPrice|null, stock, rating, imageId]
type Row = [string, string, string, number, number | null, number, number, string];
const PRODUCTS: Row[] = [
  // Electronics (10)
  ['Wireless Mouse Pro', 'electronics', 'TechNova', 899, 599, 120, 4.5, '1527864550417-7fd91fc51a46'],
  ['Mechanical Keyboard with RGB Backlight', 'electronics', 'KeyForge', 2499, 1899, 60, 4.6, '1587829741301-dc798b83add3'],
  ['True Wireless Earbuds with Charging Case', 'electronics', 'SoundWave', 1499, 999, 200, 4.4, '1590658268037-6bf12165a8df'],
  ['Braided USB-C Fast Charge Cable 2m', 'electronics', 'CableLink', 499, 299, 300, 4.3, '1583863788434-e58a36330cf0'],
  ['20000mAh Fast-Charge Power Bank', 'electronics', 'VoltCore', 1799, 1299, 80, 4.5, '1600490722773-35753aea6332'],
  ['Portable Bluetooth Speaker', 'electronics', 'SoundWave', 1999, 1499, 75, 4.4, '1608043152269-423dbba4e7e1'],
  ['LED Desk Lamp with USB Charging Port', 'electronics', 'Lumina', 1099, 749, 90, 4.3, '1507473885765-e6ed057f782c'],
  ['Over-Ear Noise-Cancelling Headphones', 'electronics', 'SoundWave', 3999, 2999, 45, 4.7, '1505740420928-5e560c06d30e'],
  ['Smart Watch Series 5 with AMOLED Display', 'electronics', 'TechNova', 4999, 3799, 40, 4.6, '1546868871-7041f2a55e12'],
  ['14-inch Laptop, 16GB RAM, 512GB SSD', 'electronics', 'TechNova', 54990, 48990, 15, 4.7, '1496181133206-80ce9b88a853'],
  // Home and Kitchen (10)
  ['Stainless Steel Water Bottle 1L', 'home-and-kitchen', 'HomeEssentials', 599, 399, 250, 4.4, '1602143407151-7111542de6e8'],
  ['Electric Kettle 1.8L with Auto Shut-Off', 'home-and-kitchen', 'HomeEssentials', 1199, 849, 70, 4.5, '1594213114663-d94db9b17125'],
  ['Airtight Storage Containers, Set of 6', 'home-and-kitchen', 'KitchenPro', 899, 649, 140, 4.3, '1556911220-bff31c812dba'],
  ['Non-Stick Frying Pan 28cm', 'home-and-kitchen', 'KitchenPro', 1099, 799, 85, 4.4, '1556909212-d5b604d0c90d'],
  ['Cotton King-Size Bedsheet with 2 Pillow Covers', 'home-and-kitchen', 'HomeEssentials', 1499, 999, 60, 4.3, '1631049307264-da0ec9d70304'],
  ['Memory Foam Pillow, Set of 2', 'home-and-kitchen', 'SleepWell', 1299, 899, 95, 4.5, '1631049035182-249014eb6fbc'],
  ['Modern Fabric Table Lamp', 'home-and-kitchen', 'Lumina', 999, 699, 55, 4.2, '1493663284031-b7e3aefcae8e'],
  ['Ceramic Dinner Set, 18 Pieces', 'home-and-kitchen', 'KitchenPro', 2499, 1799, 30, 4.6, '1603199506016-b9a594b593c0'],
  ['Aluminium Pressure Cooker 5L', 'home-and-kitchen', 'KitchenPro', 1899, 1399, 50, 4.5, '1585515320310-259814833e62'],
  ['Double-Bed Comforter Blanket', 'home-and-kitchen', 'SleepWell', 1799, 1249, 65, 4.4, '1505693416388-ac5ce068fe85'],
  // Clothing (8)
  ['Cotton Crew-Neck T-Shirts, Pack of 3', 'clothing', 'UrbanThread', 899, 599, 300, 4.3, '1521572163474-6864f9cf17ab'],
  ['Casual Slim-Fit Cotton Shirt', 'clothing', 'UrbanThread', 1199, 849, 150, 4.4, '1596755094514-f87e34085b2c'],
  ['Stretchable Slim-Fit Jeans', 'clothing', 'DenimCo', 1699, 1199, 120, 4.5, '1542272604-787c3835535d'],
  ['Track Pants with Zip Pockets', 'clothing', 'ActiveWear', 999, 699, 180, 4.2, '1552902865-b72c031ac5ea'],
  ['Fleece Pullover Hoodie', 'clothing', 'UrbanThread', 1499, 1049, 140, 4.6, '1556821840-3a63f95609a7'],
  ['Ankle-Length Cotton Socks, Pack of 6', 'clothing', 'EverydayBasics', 399, 249, 500, 4.1, '1582966772680-860e372bb558'],
  ['Graphic Print Round-Neck T-Shirt', 'clothing', 'UrbanThread', 699, 449, 220, 4.2, '1576566588028-4147f3842f27'],
  ['Classic Blue Denim Jeans, Regular Fit', 'clothing', 'DenimCo', 1499, 1099, 130, 4.4, '1475178626620-a4d074967452'],
  // Grocery and Daily Essentials (8)
  ['Premium Basmati Rice 5kg', 'grocery-and-daily-essentials', 'FarmFresh', 549, 449, 200, 4.4, '1586201375761-83865001e31c'],
  ['Whole Wheat Brown Bread Loaf 400g', 'grocery-and-daily-essentials', 'FarmFresh', 60, 45, 100, 4.0, '1509440159596-0249088772ff'],
  ['Cold-Pressed Sunflower Cooking Oil 1L', 'grocery-and-daily-essentials', 'FarmFresh', 179, 149, 220, 4.3, '1474979266404-7eaacbcd87c5'],
  ['Organic Raw Honey 500g', 'grocery-and-daily-essentials', 'NaturePure', 349, 279, 160, 4.5, '1587049352846-4a222e784d38'],
  ['Premium Assam Tea Leaves 500g', 'grocery-and-daily-essentials', 'NaturePure', 299, 239, 160, 4.5, '1564890369478-c89ca6d9cde9'],
  ['Instant Coffee Powder 200g', 'grocery-and-daily-essentials', 'BrewCraft', 449, 359, 140, 4.4, '1447933601403-0c6688de566e'],
  ['Glucose Biscuits Family Pack', 'grocery-and-daily-essentials', 'SnackBox', 99, 79, 600, 4.1, '1499636136210-6f4ee915583e'],
  ['Toned Milk 1L', 'grocery-and-daily-essentials', 'FarmFresh', 66, null, 300, 4.2, '1550583724-b2692b85b150'],
  // Personal Care (8)
  ['Anti-Dandruff Shampoo 340ml', 'personal-care', 'GlowNaturals', 349, 279, 180, 4.3, '1556228720-195a672e8a03'],
  ['Keratin Smooth Conditioner 200ml', 'personal-care', 'GlowNaturals', 299, 229, 170, 4.4, '1571781926291-c477ebfd024b'],
  ['Vitamin C Gentle Face Wash 100ml', 'personal-care', 'GlowNaturals', 249, 199, 210, 4.5, '1556228578-8c89e6adf883'],
  ['Shea Butter Deep-Moisture Body Lotion 400ml', 'personal-care', 'GlowNaturals', 399, 319, 150, 4.4, '1608248543803-ba4f8c70ae0b'],
  ['Herbal Anti-Cavity Toothpaste 150g', 'personal-care', 'OralCare+', 120, 95, 400, 4.2, '1559591937-abc3a5273d0c'],
  ['Antibacterial Liquid Hand Wash 250ml', 'personal-care', 'OralCare+', 149, 119, 260, 4.3, '1584305574647-0cc941a6b9ca'],
  ['Sunscreen SPF 50 PA+++ 50g', 'personal-care', 'GlowNaturals', 449, 359, 190, 4.5, '1570172619644-dfd03ed5d881'],
  ['Soothing Aloe Vera Gel 200ml', 'personal-care', 'NaturePure', 199, 159, 230, 4.4, '1620916566398-39f1143ab7be'],
  // Stationery (6)
  ['A5 Ruled Notebook, Pack of 4', 'stationery', 'PaperWorks', 299, 219, 350, 4.4, '1517842645767-c639042777db'],
  ['Ball Pens Blue, Box of 10', 'stationery', 'PaperWorks', 120, 89, 800, 4.2, '1503602642458-232111445657'],
  ['Sketch Pens Set of 24 Shades', 'stationery', 'Artline', 349, 269, 200, 4.5, '1452860606245-08befc0ff44b'],
  ['Sticky Notes, 400 Sheets', 'stationery', 'PaperWorks', 149, 109, 500, 4.3, '1512314889357-e157c22f938d'],
  ['Office Document File Folders, Set of 5', 'stationery', 'OfficePro', 449, 349, 180, 4.3, '1568205612837-017257d2310a'],
  ['2026 Daily Planner Diary A5', 'stationery', 'PaperWorks', 399, 299, 150, 4.4, '1506784983877-45594efa4cbe'],
  // Sports and Fitness (5)
  ['Anti-Skid Yoga Mat 6mm with Carry Strap', 'sports-and-fitness', 'ActiveWear', 799, 549, 160, 4.5, '1544367567-0f2fcb009e0b'],
  ['Speed Skipping Rope with Foam Handles', 'sports-and-fitness', 'FitGear', 299, 199, 400, 4.2, '1518611012118-696072aa579a'],
  ['Resistance Bands, Set of 3 Levels', 'sports-and-fitness', 'FitGear', 599, 399, 250, 4.4, '1571731956672-f2b94d7dd0cb'],
  ['Anti-Skid Weightlifting Gym Gloves', 'sports-and-fitness', 'FitGear', 449, 329, 220, 4.3, '1517836357463-d25dfeac3438'],
  ['Insulated Sports Water Bottle 750ml', 'sports-and-fitness', 'ActiveWear', 499, 349, 280, 4.4, '1523362628745-0c100150b504'],
  // Accessories (5)
  ['RFID-Blocking Leather Wallet', 'accessories', 'UrbanThread', 799, 549, 180, 4.5, '1627123424574-724758594e93'],
  ['Water-Resistant Laptop Backpack 30L', 'accessories', 'TravelPro', 1499, 1049, 120, 4.6, '1553062407-98eeb64c6a62'],
  ['UV-Protected Polarized Sunglasses', 'accessories', 'TravelPro', 899, 599, 200, 4.3, '1572635196237-14b3f281503f'],
  ['Classic Analog Wrist Watch', 'accessories', 'TimeCraft', 2499, 1799, 60, 4.6, '1523275335684-37898b6baf30'],
  ['Shockproof Phone Case with Kickstand', 'accessories', 'CableLink', 399, 249, 600, 4.2, '1601593346749-f7ee01b7d8b1'],
];

function slugify(input: string): string {
  return input.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function main() {
  // Roles
  const roles = {} as Record<string, string>;
  for (const [name, description] of [
    ['CUSTOMER', 'Regular shoppers'],
    ['ADMIN', 'Full platform administration'],
    ['SUPPORT_AGENT', 'Customer support operations'],
  ] as const) {
    const role = await prisma.role.upsert({
      where: { name },
      update: { description },
      create: { name, description },
    });
    roles[name] = role.id;
  }

  // Categories
  const categoryIds = new Map<string, string>();
  for (const c of CATEGORIES) {
    const cat = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, imageUrl: c.imageUrl, isActive: true },
      create: c,
    });
    categoryIds.set(c.slug, cat.id);
  }

  // Demo users are seeded ONLY outside production (or when explicitly
  // opted in with ALLOW_DEMO_USERS=true). Known-password accounts must
  // never be created silently in a production database. See docs/DEPLOYMENT.md.
  const allowDemoUsers =
    process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_USERS === 'true';
  const demoUsers: { email: string; name: string; role: string; password: string }[] = allowDemoUsers
    ? [
        { email: 'admin@shopverse.local', name: 'Platform Admin', role: 'ADMIN', password: 'Admin@123' },
        { email: 'support@shopverse.local', name: 'Support Agent', role: 'SUPPORT_AGENT', password: 'Support@123' },
        { email: 'customer@shopverse.local', name: 'Demo Customer', role: 'CUSTOMER', password: 'Customer@123' },
      ]
    : [];
  if (!allowDemoUsers) {
    console.warn(
      '[seed] Production mode: skipping demo users (set ALLOW_DEMO_USERS=true only for a throwaway staging database).',
    );
  }
  const userIds = new Map<string, string>();
  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, roleId: roles[u.role] },
      create: {
        name: u.name,
        email: u.email,
        passwordHash: await bcrypt.hash(u.password, 12),
        roleId: roles[u.role],
      },
    });
    userIds.set(u.email, user.id);
    await prisma.cart.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
  }

  // Products (60)
  let i = 0;
  for (const [name, catSlug, brand, price, discounted, stock, rating, imageId] of PRODUCTS) {
    i += 1;
    const slug = slugify(name);
    const sku = `SV-${catSlug.slice(0, 3).toUpperCase()}-${String(i).padStart(4, '0')}`;
    const categoryId = categoryIds.get(catSlug)!;
    const product = await prisma.product.upsert({
      where: { slug },
      update: {
        name, sku, brand,
        price: new Prisma.Decimal(price),
        discountedPrice: discounted == null ? null : new Prisma.Decimal(discounted),
        stockQuantity: stock,
        rating: new Prisma.Decimal(rating),
        imageUrl: img(imageId),
        isActive: true,
      },
      create: {
        name,
        slug,
        sku,
        description: `${name} by ${brand}. Genuine ${brand} product sourced for everyday use, backed by easy returns through your Shopverse account. Built for durability and daily reliability — see specifications on the product page and customer reviews from verified buyers.`,
        categoryId,
        brand,
        price: new Prisma.Decimal(price),
        discountedPrice: discounted == null ? null : new Prisma.Decimal(discounted),
        stockQuantity: stock,
        imageUrl: img(imageId),
        isActive: true,
        rating: new Prisma.Decimal(rating),
        reviewCount: 12 + ((i * 13) % 180),
        images: { create: [{ url: img(imageId), alt: name, sortOrder: 0 }] },
      },
    });
    // Ensure a gallery image exists for upserted rows too.
    const imageCount = await prisma.productImage.count({ where: { productId: product.id } });
    if (imageCount === 0) {
      await prisma.productImage.create({
        data: { productId: product.id, url: img(imageId), alt: name, sortOrder: 0 },
      });
    }
  }

  // A few approved example reviews on the first products (from demo customer;
  // skipped automatically when demo users were not seeded, e.g. production).
  const customerId = userIds.get('customer@shopverse.local');
  const firstProducts = customerId
    ? await prisma.product.findMany({ take: 5, orderBy: { createdAt: 'asc' } })
    : [];
  const samples = [
    { rating: 5, title: 'Great quality', body: 'Exactly as described. Delivery was quick and packaging was neat.' },
    { rating: 4, title: 'Good value for money', body: 'Works well for daily use. Would buy again.' },
    { rating: 5, title: 'Exceeded expectations', body: 'Better than expected at this price point. Recommended.' },
  ];
  for (const [idx, product] of firstProducts.entries()) {
    if (!customerId) break;
    const s = samples[idx % samples.length];
    await prisma.productReview.upsert({
      where: { productId_userId: { productId: product.id, userId: customerId } },
      update: { ...s, isApproved: true },
      create: { productId: product.id, userId: customerId, ...s, isApproved: true },
    });
  }

  const [productCount, categoryCount, userCount] = await Promise.all([
    prisma.product.count(),
    prisma.category.count(),
    prisma.user.count(),
  ]);
  console.log(`Seed complete: ${categoryCount} categories, ${productCount} products, ${userCount} users.`);
  if (allowDemoUsers) {
    console.log('Demo logins: admin@shopverse.local / Admin@123 · support@shopverse.local / Support@123 · customer@shopverse.local / Customer@123');
  } else {
    console.log('No demo users seeded (production). Create the first admin via /register then promote the role in the database, or seed a staging DB with ALLOW_DEMO_USERS=true.');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
