import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  LeadStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PrismaClient,
  Role,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is required to run seed");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function getSeedPassword(envKey: string, devFallback: string): string {
  const value = process.env[envKey];
  if (value && value.trim().length > 0) {
    return value;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(`${envKey} must be set when seeding in production`);
  }
  return devFallback;
}

async function main() {
  const adminPassword = getSeedPassword("SEED_ADMIN_PASSWORD", "DevAdmin#2026");
  const salesPassword = getSeedPassword("SEED_SALES_PASSWORD", "DevSales#2026");
  const customerPassword = getSeedPassword(
    "SEED_CUSTOMER_PASSWORD",
    "DevCustomer#2026"
  );

  const [adminHash, salesHash, customerHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(salesPassword, 10),
    bcrypt.hash(customerPassword, 10),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: "admin@virarorganics.com" },
    update: {
      name: "Aarav Kulkarni",
      phone: "+919820000001",
      role: Role.ADMIN,
      passwordHash: adminHash,
    },
    create: {
      name: "Aarav Kulkarni",
      email: "admin@virarorganics.com",
      phone: "+919820000001",
      role: Role.ADMIN,
      passwordHash: adminHash,
    },
  });

  const salesExec = await prisma.user.upsert({
    where: { email: "sales@virarorganics.com" },
    update: {
      name: "Meera Patil",
      phone: "+919820000002",
      role: Role.SALES_EXECUTIVE,
      passwordHash: salesHash,
    },
    create: {
      name: "Meera Patil",
      email: "sales@virarorganics.com",
      phone: "+919820000002",
      role: Role.SALES_EXECUTIVE,
      passwordHash: salesHash,
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: "customer@virarorganics.com" },
    update: {
      name: "Rohan Deshmukh",
      phone: "+919820000003",
      role: Role.CUSTOMER,
      passwordHash: customerHash,
    },
    create: {
      name: "Rohan Deshmukh",
      email: "customer@virarorganics.com",
      phone: "+919820000003",
      role: Role.CUSTOMER,
      passwordHash: customerHash,
    },
  });

  await prisma.address.upsert({
    where: { id: "seed-address-customer-1" },
    update: {
      userId: customer.id,
      fullName: "Rohan Deshmukh",
      phone: "+919820000003",
      line1: "204, Green Valley Residency, Agashi Road",
      line2: "Virar West",
      city: "Palghar",
      state: "Maharashtra",
      postalCode: "401303",
      isDefault: true,
    },
    create: {
      id: "seed-address-customer-1",
      userId: customer.id,
      fullName: "Rohan Deshmukh",
      phone: "+919820000003",
      line1: "204, Green Valley Residency, Agashi Road",
      line2: "Virar West",
      city: "Palghar",
      state: "Maharashtra",
      postalCode: "401303",
      isDefault: true,
    },
  });

  const categoryData = [
    {
      name: "Grains & Millets",
      slug: "grains-and-millets",
      description: "Unpolished organic rice, millets, and heritage grains.",
    },
    {
      name: "Cold-Pressed Oils",
      slug: "cold-pressed-oils",
      description: "Wood-pressed (lakdi ghani) unrefined cooking oils.",
    },
    {
      name: "Spices & Condiments",
      slug: "spices-and-condiments",
      description: "Single-origin farm-dried whole and ground organic spices.",
    },
    {
      name: "Sweeteners & Honey",
      slug: "sweeteners-and-honey",
      description: "Raw forest honey and chemical-free palm & cane jaggery.",
    },
  ];

  const categoriesBySlug = new Map<string, string>();
  for (const cat of categoryData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: cat,
    });
    categoriesBySlug.set(record.slug, record.id);
  }

  const productsData = [
    {
      name: "Organic Indrayani Rice",
      slug: "organic-indrayani-rice",
      description:
        "Aromatic, unpolished Indrayani rice sourced from chemical-free farms in Maharashtra.",
      priceInPaise: 18500,
      unit: "1 kg",
      stock: 45,
      categorySlug: "grains-and-millets",
    },
    {
      name: "Organic Foxtail Millet (Kangni)",
      slug: "organic-foxtail-millet",
      description:
        "High-fiber, gluten-free foxtail millet cleaned and stone-free.",
      priceInPaise: 14500,
      unit: "1 kg",
      stock: 30,
      categorySlug: "grains-and-millets",
    },
    {
      name: "Organic Nachni (Finger Millet) Flour",
      slug: "organic-nachni-flour",
      description:
        "Stone-milled sprouted ragi flour rich in natural calcium and iron.",
      priceInPaise: 11000,
      unit: "500 g",
      stock: 50,
      categorySlug: "grains-and-millets",
    },
    {
      name: "Organic Khapli Emmer Wheat",
      slug: "organic-khapli-emmer-wheat",
      description:
        "Ancient low-gluten khapli wheat grains ideal for soft rotis.",
      priceInPaise: 16000,
      unit: "1 kg",
      stock: 25,
      categorySlug: "grains-and-millets",
    },
    {
      name: "Wood-Pressed Groundnut Oil",
      slug: "wood-pressed-groundnut-oil",
      description:
        "Cold-pressed in a traditional wooden ghani from sun-dried Saurashtra peanuts.",
      priceInPaise: 42000,
      unit: "1 L",
      stock: 22,
      categorySlug: "cold-pressed-oils",
    },
    {
      name: "Wood-Pressed Virgin Coconut Oil",
      slug: "wood-pressed-coconut-oil",
      description:
        "Unrefined cold-pressed coconut oil from coastal Konkan farms.",
      priceInPaise: 48000,
      unit: "1 L",
      stock: 18,
      categorySlug: "cold-pressed-oils",
    },
    {
      name: "Cold-Pressed Black Sesame Oil",
      slug: "cold-pressed-sesame-oil",
      description:
        "Nutrient-dense til oil cold-extracted without heat or hexane.",
      priceInPaise: 39000,
      unit: "500 ml",
      stock: 15,
      categorySlug: "cold-pressed-oils",
    },
    {
      name: "Selam Organic Turmeric Powder",
      slug: "selam-organic-turmeric-powder",
      description:
        "High-curcumin sun-dried turmeric rhizomes ground in small batches.",
      priceInPaise: 15500,
      unit: "250 g",
      stock: 60,
      categorySlug: "spices-and-condiments",
    },
    {
      name: "Malabar Organic Black Pepper",
      slug: "malabar-organic-black-pepper",
      description:
        "Bold, aromatic whole black peppercorns harvested from shade-grown vines.",
      priceInPaise: 29500,
      unit: "250 g",
      stock: 20,
      categorySlug: "spices-and-condiments",
    },
    {
      name: "Kashmiri Organic Red Chilli Powder",
      slug: "kashmiri-organic-red-chilli-powder",
      description:
        "Mildly spiced vibrant red chilli powder with zero artificial colour.",
      priceInPaise: 21000,
      unit: "250 g",
      stock: 35,
      categorySlug: "spices-and-condiments",
    },
    {
      name: "Wild Forest Raw Honey",
      slug: "wild-forest-raw-honey",
      description:
        "Unheated, unfiltered raw multiflora honey ethically harvested from Western Ghats.",
      priceInPaise: 55000,
      unit: "500 g",
      stock: 12,
      categorySlug: "sweeteners-and-honey",
    },
    {
      name: "Organic Sugarcane Jaggery Powder",
      slug: "organic-jaggery-powder",
      description:
        "Sulphur-free, natural golden jaggery powder made without chemical clarifiers.",
      priceInPaise: 12500,
      unit: "1 kg",
      stock: 40,
      categorySlug: "sweeteners-and-honey",
    },
  ];

  const productsBySlug = new Map<
    string,
    { id: string; name: string; priceInPaise: number }
  >();

  for (const item of productsData) {
    const categoryId = categoriesBySlug.get(item.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug: ${item.categorySlug}`);
    }
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description,
        priceInPaise: item.priceInPaise,
        unit: item.unit,
        stock: item.stock,
        imageUrl: `/products/${item.slug}.jpg`,
        categoryId,
        isActive: true,
      },
      create: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        priceInPaise: item.priceInPaise,
        unit: item.unit,
        stock: item.stock,
        imageUrl: `/products/${item.slug}.jpg`,
        categoryId,
        isActive: true,
      },
    });
    productsBySlug.set(product.slug, {
      id: product.id,
      name: product.name,
      priceInPaise: product.priceInPaise,
    });
  }

  const rice = productsBySlug.get("organic-indrayani-rice")!;
  const groundnutOil = productsBySlug.get("wood-pressed-groundnut-oil")!;
  const turmeric = productsBySlug.get("selam-organic-turmeric-powder")!;
  const honey = productsBySlug.get("wild-forest-raw-honey")!;
  const jaggery = productsBySlug.get("organic-jaggery-powder")!;

  const today = new Date();
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const leadsData = [
    {
      id: "seed-lead-1",
      name: "Suresh Nair",
      phone: "+919811111101",
      email: "suresh@coastalcafe.in",
      productId: groundnutOil.id,
      productName: groundnutOil.name,
      requestedQuantity: 40,
      message: "Monthly restaurant supply enquiry for 1L groundnut oil cans.",
      status: LeadStatus.NEW,
      followUpDate: today,
      userId: null,
      assignedToId: salesExec.id,
    },
    {
      id: "seed-lead-2",
      name: "Ananya Joshi",
      phone: "+919811111102",
      email: "ananya@greenbasket.co.in",
      productId: rice.id,
      productName: rice.name,
      requestedQuantity: 100,
      message: "Looking for 100 kg bulk pricing for retail store launch.",
      status: LeadStatus.CONTACTED,
      followUpDate: today,
      userId: null,
      assignedToId: salesExec.id,
    },
    {
      id: "seed-lead-3",
      name: "Vikram Mehta",
      phone: "+919811111103",
      email: "vikram@wellnessfoods.in",
      productId: honey.id,
      productName: honey.name,
      requestedQuantity: 25,
      message: "Need corporate Diwali gifting jars with lab test certificate.",
      status: LeadStatus.CONVERTED,
      followUpDate: null,
      userId: null,
      assignedToId: salesExec.id,
    },
    {
      id: "seed-lead-4",
      name: "Priya Sharma",
      phone: "+919811111104",
      email: "priya.sharma@example.com",
      productId: turmeric.id,
      productName: turmeric.name,
      requestedQuantity: 50,
      message: "Wholesale enquiry for organic turmeric powder.",
      status: LeadStatus.NEW,
      followUpDate: tomorrow,
      userId: customer.id,
      assignedToId: salesExec.id,
    },
    {
      id: "seed-lead-5",
      name: "Karan Verma",
      phone: "+919811111105",
      email: "karan@bakeryhouse.in",
      productId: jaggery.id,
      productName: jaggery.name,
      requestedQuantity: 80,
      message: "Requested quote for bulk sugarcane jaggery powder.",
      status: LeadStatus.LOST,
      followUpDate: nextWeek,
      userId: null,
      assignedToId: admin.id,
    },
  ];

  for (const lead of leadsData) {
    await prisma.lead.upsert({
      where: { id: lead.id },
      update: {
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        productId: lead.productId,
        productName: lead.productName,
        requestedQuantity: lead.requestedQuantity,
        message: lead.message,
        status: lead.status,
        followUpDate: lead.followUpDate,
        userId: lead.userId,
        assignedToId: lead.assignedToId,
      },
      create: lead,
    });
  }

  await prisma.leadNote.upsert({
    where: { id: "seed-lead-note-1" },
    update: {
      content: "Called Ananya; shared wholesale rate card over email.",
    },
    create: {
      id: "seed-lead-note-1",
      leadId: "seed-lead-2",
      authorId: salesExec.id,
      content: "Called Ananya; shared wholesale rate card over email.",
    },
  });

  await prisma.leadNote.upsert({
    where: { id: "seed-lead-note-2" },
    update: {
      content: "Confirmed 25 jars order and dispatched invoice.",
    },
    create: {
      id: "seed-lead-note-2",
      leadId: "seed-lead-3",
      authorId: admin.id,
      content: "Confirmed 25 jars order and dispatched invoice.",
    },
  });

  const ordersData = [
    {
      orderNumber: "VO-2026-0001",
      status: OrderStatus.DELIVERED,
      paymentMethod: PaymentMethod.COD,
      paymentStatus: PaymentStatus.CAPTURED,
      paidAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000),
      razorpayOrderId: null,
      razorpayPaymentId: null,
      items: [
        {
          product: rice,
          quantity: 2,
        },
        {
          product: turmeric,
          quantity: 1,
        },
      ],
    },
    {
      orderNumber: "VO-2026-0002",
      status: OrderStatus.PAID,
      paymentMethod: PaymentMethod.RAZORPAY,
      paymentStatus: PaymentStatus.CAPTURED,
      paidAt: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000),
      razorpayOrderId: "order_seed_virar_0002",
      razorpayPaymentId: "pay_seed_virar_0002",
      items: [
        {
          product: groundnutOil,
          quantity: 1,
        },
        {
          product: honey,
          quantity: 1,
        },
      ],
    },
    {
      orderNumber: "VO-2026-0003",
      status: OrderStatus.PENDING,
      paymentMethod: PaymentMethod.COD,
      paymentStatus: PaymentStatus.PENDING,
      paidAt: null,
      razorpayOrderId: null,
      razorpayPaymentId: null,
      items: [
        {
          product: jaggery,
          quantity: 3,
        },
      ],
    },
  ];

  for (const ord of ordersData) {
    const existingOrder = await prisma.order.findUnique({
      where: { orderNumber: ord.orderNumber },
    });
    if (existingOrder) {
      continue;
    }

    const totalAmountInPaise = ord.items.reduce(
      (sum, item) => sum + item.product.priceInPaise * item.quantity,
      0
    );

    await prisma.order.create({
      data: {
        orderNumber: ord.orderNumber,
        userId: customer.id,
        status: ord.status,
        paymentMethod: ord.paymentMethod,
        totalAmountInPaise,
        shippingName: "Rohan Deshmukh",
        shippingPhone: "+919820000003",
        shippingLine1: "204, Green Valley Residency, Agashi Road",
        shippingLine2: "Virar West",
        shippingCity: "Palghar",
        shippingState: "Maharashtra",
        shippingPostalCode: "401303",
        items: {
          create: ord.items.map((item) => ({
            productId: item.product.id,
            productNameSnapshot: item.product.name,
            unitPriceInPaise: item.product.priceInPaise,
            quantity: item.quantity,
            lineTotalInPaise: item.product.priceInPaise * item.quantity,
          })),
        },
        payment: {
          create: {
            method: ord.paymentMethod,
            status: ord.paymentStatus,
            amountInPaise: totalAmountInPaise,
            razorpayOrderId: ord.razorpayOrderId,
            razorpayPaymentId: ord.razorpayPaymentId,
            paidAt: ord.paidAt,
          },
        },
      },
    });
  }

  const counts = {
    users: await prisma.user.count(),
    addresses: await prisma.address.count(),
    categories: await prisma.category.count(),
    products: await prisma.product.count(),
    leads: await prisma.lead.count(),
    leadNotes: await prisma.leadNote.count(),
    orders: await prisma.order.count(),
    orderItems: await prisma.orderItem.count(),
    payments: await prisma.payment.count(),
  };

  console.log("Seed completed successfully:", counts);
}

main()
  .catch((error) => {
    console.error("Error running seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
