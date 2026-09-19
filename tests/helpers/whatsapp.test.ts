import { normalizeWhatsAppPhoneNumber, formatWhatsAppReceiptMessage, generateWhatsAppOrderUrl } from "../../src/lib/whatsapp";

function testWhatsApp() {
  console.log("Testing WhatsApp Helper Functions...");

  // 1. Phone Normalization Tests
  const p1 = normalizeWhatsAppPhoneNumber("01012345678");
  if (p1 !== "201012345678") throw new Error(`Expected 201012345678, got ${p1}`);

  const p2 = normalizeWhatsAppPhoneNumber("+20 11 2345 6789");
  if (p2 !== "201123456789") throw new Error(`Expected 201123456789, got ${p2}`);

  const p3 = normalizeWhatsAppPhoneNumber("00201234567890");
  if (p3 !== "201234567890") throw new Error(`Expected 201234567890, got ${p3}`);

  const p4 = normalizeWhatsAppPhoneNumber("invalid");
  if (p4 !== null) throw new Error(`Expected null, got ${p4}`);

  console.log("✓ Phone normalization tests passed");

  // 2. Message Formatting Tests
  const msg = formatWhatsAppReceiptMessage({
    orderNumber: "ORD-1234",
    brandName: "Flower",
    platformName: "Talabat",
    items: [
      { name: "Spicy Tuna Roll", quantity: 2, price: 120 },
      { name: "Salmon Nigiri", quantity: 1, price: 80 },
    ],
    subtotal: 320,
    deliveryFee: 30,
    grandTotal: 350,
    paymentMethod: "CASH",
    customer: {
      name: "أحمد علي",
      phone: "01012345678",
      address: "المعادي",
    },
    notes: "بدون وسابي",
  }, {
    storeName: "Tokyo Sushi",
    phone: "01099887766",
    receiptFooter: "شكراً لتعاملكم معنا",
  });

  if (!msg.includes("Tokyo Sushi")) throw new Error("Missing store name");
  if (!msg.includes("ORD-1234")) throw new Error("Missing order number");
  if (!msg.includes("Spicy Tuna Roll")) throw new Error("Missing items");
  if (!msg.includes("350.00")) throw new Error("Missing grand total");

  console.log("✓ Message formatting tests passed");

  // 3. URL Generation Test
  const url = generateWhatsAppOrderUrl({
    orderNumber: "ORD-1234",
    items: [{ name: "Roll", quantity: 1, price: 50 }],
    grandTotal: 50,
    customer: { phone: "01012345678" },
  });

  if (!url || !url.startsWith("https://wa.me/201012345678?text=")) {
    throw new Error(`Invalid generated URL: ${url}`);
  }

  console.log("✓ URL generation tests passed");
  console.log("🎉 All WhatsApp tests passed!");
}

testWhatsApp();
