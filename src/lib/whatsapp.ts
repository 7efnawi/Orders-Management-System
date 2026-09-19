// Helper module for WhatsApp 1-Click Customer Dispatch
// يقوم بتنسيق أرقام الهواتف وتوليد رسائل الفواتير والطلبات المنسقة بالعربية

export interface WhatsAppOrderItem {
  name: string;
  quantity: number;
  price?: number;
}

export interface WhatsAppCustomerPayload {
  name?: string | null;
  phone?: string | null;
  address?: string | null;
}

export interface WhatsAppOrderPayload {
  orderNumber?: string | null;
  brandName?: string | null;
  platformName?: string | null;
  createdAt?: Date | string | null;
  customer?: WhatsAppCustomerPayload | null;
  items: WhatsAppOrderItem[];
  subtotal?: number;
  deliveryFee?: number;
  discount?: number;
  grandTotal: number;
  paymentMethod?: string | null;
  notes?: string | null;
  currency?: string;
}

export interface WhatsAppStoreInfo {
  storeName?: string | null;
  phone?: string | null;
  receiptHeader?: string | null;
  receiptFooter?: string | null;
  currency?: string | null;
}

/**
 * تنظيف وتنسيق رقم الهاتف ليتوافق مع معيار WhatsApp الدولي wa.me
 * يدعم الأرقام المصرية (010, 011, 012, 015) والأرقام الدولية
 */
export function normalizeWhatsAppPhoneNumber(rawPhone?: string | null): string | null {
  if (!rawPhone) return null;

  // إزالة أي مسافات، شرطات، أقواس، أو علامات غير رقمية
  let cleaned = rawPhone.replace(/\D/g, "");
  if (!cleaned) return null;

  // التعامل مع البوادئ الدولية 00
  if (cleaned.startsWith("00")) {
    cleaned = cleaned.substring(2);
  }

  // معالجة الأرقام المصرية: 01xxxxxxxxx (11 رقم) ➔ 201xxxxxxxxx
  if (cleaned.length === 11 && cleaned.startsWith("01")) {
    return `20${cleaned.substring(1)}`;
  }

  // في حال إدخال 1xxxxxxxxx (10 أرقام)
  if (cleaned.length === 10 && cleaned.startsWith("1")) {
    return `20${cleaned}`;
  }

  // رقم دولي مكتمل (أكثر من 8 أرقام)
  if (cleaned.length >= 8) {
    return cleaned;
  }

  return null;
}

/**
 * صياغة رسالة واتساب أنيقة ومنسقة بالعربية تتضمن تفاصيل الطلب والفاتورة
 */
export function formatWhatsAppReceiptMessage(
  order: WhatsAppOrderPayload,
  storeInfo?: WhatsAppStoreInfo | null
): string {
  const storeTitle = storeInfo?.storeName || "مطعم السوشي";
  const cur = storeInfo?.currency || order.currency || "ج.م";
  const orderNum = order.orderNumber || "POS";
  
  const d = order.createdAt ? new Date(order.createdAt) : new Date();
  const dateStr = d.toISOString().replace("T", " ").substring(0, 16);

  const lines: string[] = [];

  // 1. الترويسة
  lines.push(`🍱 *طلبك من ${storeTitle}*`);
  if (storeInfo?.receiptHeader) {
    lines.push(`_${storeInfo.receiptHeader}_`);
  }
  lines.push("━━━━━━━━━━━━━━━━━━━━━");

  // 2. بيانات الطلب الأساسية
  lines.push(`📋 *رقم الطلب:* #${orderNum}`);
  if (order.brandName) {
    lines.push(`🏷️ *البراند:* ${order.brandName}`);
  }
  if (order.platformName) {
    lines.push(`📱 *المنصة:* ${order.platformName}`);
  }
  lines.push(`⏰ *التاريخ:* ${dateStr}`);
  lines.push("━━━━━━━━━━━━━━━━━━━━━");

  // 3. الأصناف المطلوبة
  lines.push("🥢 *الأصناف المطلوبة:*");
  if (order.items.length === 0) {
    lines.push("• (لا توجد أصناف)");
  } else {
    order.items.forEach((item) => {
      const pricePart = item.price !== undefined ? ` (${(item.price * item.quantity).toFixed(2)} ${cur})` : "";
      lines.push(`• *${item.quantity}x* ${item.name}${pricePart}`);
    });
  }
  lines.push("━━━━━━━━━━━━━━━━━━━━━");

  // 4. الحسابات والماليات
  if (order.subtotal !== undefined && order.subtotal > 0) {
    lines.push(`💵 *المجموع الفرعي:* ${order.subtotal.toFixed(2)} ${cur}`);
  }
  if (order.deliveryFee !== undefined && order.deliveryFee > 0) {
    lines.push(`🛵 *رسوم التوصيل:* +${order.deliveryFee.toFixed(2)} ${cur}`);
  }
  if (order.discount !== undefined && order.discount > 0) {
    lines.push(`🎁 *الخصم:* -${order.discount.toFixed(2)} ${cur}`);
  }

  lines.push(`💰 *الإجمالي النهائي:* *${order.grandTotal.toFixed(2)} ${cur}*`);
  if (order.paymentMethod) {
    lines.push(`💳 *طريقة الدفع:* ${order.paymentMethod}`);
  }

  // 5. بيانات العميل والتوصيل
  if (order.customer?.name || order.customer?.address || order.notes) {
    lines.push("━━━━━━━━━━━━━━━━━━━━━");
    if (order.customer?.name) {
      lines.push(`👤 *العميل:* ${order.customer.name}`);
    }
    if (order.customer?.address) {
      lines.push(`📍 *العنوان:* ${order.customer.address}`);
    }
    if (order.notes) {
      lines.push(`📝 *ملاحظات:* ${order.notes}`);
    }
  }

  // 6. التذييل
  lines.push("━━━━━━━━━━━━━━━━━━━━━");
  lines.push(storeInfo?.receiptFooter || "شكراً لاختياركم لنا — نسعد دائماً بخدمتكم! ✨");
  if (storeInfo?.phone) {
    lines.push(`☎ *خدمة العملاء:* ${storeInfo.phone}`);
  }

  return lines.join("\n");
}

/**
 * توليد رابط إرسال واتساب مباشر بضغطة واحدة (wa.me)
 */
export function generateWhatsAppOrderUrl(
  order: WhatsAppOrderPayload,
  storeInfo?: WhatsAppStoreInfo | null
): string | null {
  const normalizedPhone = normalizeWhatsAppPhoneNumber(order.customer?.phone);
  if (!normalizedPhone) return null;

  const message = formatWhatsAppReceiptMessage(order, storeInfo);
  const encodedMessage = encodeURIComponent(message);

  return `https://wa.me/${normalizedPhone}?text=${encodedMessage}`;
}
