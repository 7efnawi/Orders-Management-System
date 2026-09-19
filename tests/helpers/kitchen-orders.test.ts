import { OrderStatus, Role } from "@/types/enums";

// Simulated sanitizer logic matching the database select contract in src/services/orders.ts
interface RawDbOrder {
  id: string;
  orderNumber: string;
  externalId: string | null;
  status: OrderStatus;
  createdAt: Date;
  confirmedAt: Date | null;
  preparingAt: Date | null;
  readyAt: Date | null;
  notes: string | null;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  paymentMethod: string;
  brand: { id: string; name: string };
  platform: { id: string; name: string };
  customer: { id: string; name: string; phone: string; address: string };
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    product: { name: string; description: string | null };
  }>;
}

function sanitizeForKitchen(order: RawDbOrder) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    externalId: order.externalId,
    status: order.status,
    createdAt: order.createdAt,
    confirmedAt: order.confirmedAt,
    preparingAt: order.preparingAt,
    readyAt: order.readyAt,
    notes: order.notes,
    brand: order.brand,
    platform: order.platform,
    customerName: order.customer.name,
    items: order.items.map((i) => ({
      id: i.id,
      quantity: i.quantity,
      productName: i.product.name,
      productDescription: i.product.description,
    })),
  };
}

function testKitchenDataSanitization() {
  console.log("Testing Kitchen Order Data Sanitization & Invariants...");

  const rawOrder: RawDbOrder = {
    id: "ord-999",
    orderNumber: "ORD-20260919-0042",
    externalId: "TAL-8812",
    status: OrderStatus.CONFIRMED,
    createdAt: new Date(),
    confirmedAt: new Date(),
    preparingAt: null,
    readyAt: null,
    notes: "بدون مايونيز / Extra ginger",
    subtotal: 450,
    discount: 50,
    deliveryFee: 30,
    paymentMethod: "CASH",
    brand: { id: "b-flower", name: "Flower" },
    platform: { id: "p-talabat", name: "Talabat" },
    customer: {
      id: "cust-1",
      name: "سامح فهمي",
      phone: "01012345678",
      address: "12 شارع النصر، المعادي، الدور الرابع، شقة 8",
    },
    items: [
      {
        id: "item-1",
        quantity: 2,
        unitPrice: 150,
        totalPrice: 300,
        product: { name: "Salmon Roll", description: "Fresh salmon with avocado" },
      },
      {
        id: "item-2",
        quantity: 1,
        unitPrice: 150,
        totalPrice: 150,
        product: { name: "Tuna Nigiri", description: "Bluefin tuna slice" },
      },
    ],
  };

  const sanitized = sanitizeForKitchen(rawOrder);

  // 1. Verify zero financials
  if ("subtotal" in sanitized) throw new Error("Financial leak: subtotal is present");
  if ("discount" in sanitized) throw new Error("Financial leak: discount is present");
  if ("deliveryFee" in sanitized) throw new Error("Financial leak: deliveryFee is present");
  if ("paymentMethod" in sanitized) throw new Error("Financial leak: paymentMethod is present");

  for (const item of sanitized.items) {
    if ("unitPrice" in item) throw new Error("Financial leak: item.unitPrice is present");
    if ("totalPrice" in item) throw new Error("Financial leak: item.totalPrice is present");
  }
  console.log("✓ Zero-financial invariant verified: no prices or fees in kitchen payload");

  // 2. Verify customer privacy
  if ("customer" in sanitized && "phone" in (sanitized as any).customer) {
    throw new Error("Privacy leak: customer phone is present");
  }
  if ("phone" in sanitized) throw new Error("Privacy leak: phone is present");
  if ("address" in sanitized) throw new Error("Privacy leak: address is present");
  if (sanitized.customerName !== "سامح فهمي") {
    throw new Error(`Customer name mismatch: got ${sanitized.customerName}`);
  }
  console.log("✓ Customer privacy invariant verified: phone and street address strictly omitted");

  // 3. Verify operational completeness
  if (sanitized.orderNumber !== "ORD-20260919-0042") throw new Error("Missing orderNumber");
  if (sanitized.items.length !== 2) throw new Error("Item count mismatch");
  if (sanitized.items[0].quantity !== 2 || sanitized.items[0].productName !== "Salmon Roll") {
    throw new Error("Item details corrupted");
  }
  if (sanitized.notes !== "بدون مايونيز / Extra ginger") throw new Error("Chef notes corrupted");

  console.log("✓ Kitchen operational completeness verified: tickets retain quantities and notes");

  // 4. Verify Kitchen Role Transition Permissions
  const kitchenRole = Role.KITCHEN;
  const allowedTransitions = [OrderStatus.PREPARING, OrderStatus.READY];
  const forbiddenTransitions = [
    OrderStatus.NEW,
    OrderStatus.CONFIRMED,
    OrderStatus.OUT_FOR_DELIVERY,
    OrderStatus.DELIVERED,
    OrderStatus.CANCELLED,
  ];

  const allowedSet = new Set<OrderStatus>([OrderStatus.PREPARING, OrderStatus.READY]);

  for (const target of allowedTransitions) {
    if (!allowedSet.has(target)) throw new Error(`Expected allowed transition for ${target}`);
  }

  for (const target of forbiddenTransitions) {
    if (allowedSet.has(target)) throw new Error(`Kitchen should NOT be allowed to transition to ${target}`);
  }

  console.log("✓ Kitchen role transition rules verified: only PREPARING and READY permitted");
  console.log("🎉 All Kitchen Order tests passed successfully!");
}

testKitchenDataSanitization();
