import ExcelJS from "exceljs";

export interface InventoryExcelRow {
  name: string;
  consumptionUnit: string;
  purchaseUnit: string;
  conversionFactor: number;
  currentStock: number;
  reorderLevel: number;
  averageCost: number;
  stockValue: number;
  status: "OK" | "LOW" | "OUT";
}

export interface InventoryExcelOptions {
  storeName?: string;
  currency?: string;
  isAr?: boolean;
}

/**
 * Generates a native styled `.xlsx` workbook for raw material inventory valuation & reorder tracking.
 */
export async function generateInventoryExcelWorkbook(
  rows: InventoryExcelRow[],
  options: InventoryExcelOptions = {}
): Promise<Buffer> {
  const {
    storeName = "Order Control System",
    currency = "EGP",
    isAr = true,
  } = options;

  const ExcelModule = ExcelJS as unknown as {
    Workbook?: typeof ExcelJS.Workbook;
    default?: { Workbook?: typeof ExcelJS.Workbook };
  };
  const WorkbookClass =
    ExcelModule.Workbook || ExcelModule.default?.Workbook || ExcelJS.Workbook;
  const workbook = new WorkbookClass();
  workbook.creator = storeName;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(
    isAr ? "جرد المخزون والخامات" : "Inventory Valuation",
    { views: [{ rightToLeft: isAr }] }
  );

  sheet.columns = [
    { key: "name", width: 28 },
    { key: "currentStock", width: 16 },
    { key: "consumptionUnit", width: 14 },
    { key: "purchaseUnit", width: 16 },
    { key: "conversionFactor", width: 14 },
    { key: "reorderLevel", width: 16 },
    { key: "averageCost", width: 18 },
    { key: "stockValue", width: 18 },
    { key: "status", width: 16 },
  ];

  const titleRow = sheet.addRow([
    isAr
      ? `${storeName} — تقرير المخزون وتقييم الخامات (${currency})`
      : `${storeName} — Inventory & Raw Material Valuation (${currency})`,
  ]);
  sheet.mergeCells(1, 1, 1, 9);
  titleRow.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
  titleRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F172A" },
  };
  titleRow.alignment = { horizontal: "center", vertical: "middle" };
  titleRow.height = 30;

  const totalValue = rows.reduce((sum, r) => sum + r.stockValue, 0);
  const lowCount = rows.filter((r) => r.status === "LOW").length;
  const outCount = rows.filter((r) => r.status === "OUT").length;

  const kpiRow = sheet.addRow([
    isAr ? "إجمالي الأصناف" : "Total Ingredients",
    rows.length,
    isAr ? "إجمالي القيمة" : "Total Valuation",
    Math.round(totalValue * 100) / 100,
    currency,
    isAr ? "قارب على النفاد" : "Low Stock",
    lowCount,
    isAr ? "نفد من المخزون" : "Out of Stock",
    outCount,
  ]);
  kpiRow.font = { bold: true, size: 11, color: { argb: "FF0F172A" } };
  kpiRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF1F5F9" },
  };
  kpiRow.height = 24;

  sheet.addRow([]);

  const headerRow = sheet.addRow(
    isAr
      ? [
          "الخامة",
          "الرصيد الحالي",
          "وحدة الاستهلاك",
          "وحدة الشراء",
          "معامل التحويل",
          "حد إعادة الطلب",
          `متوسط التكلفة (${currency})`,
          `قيمة المخزون (${currency})`,
          "الحالة",
        ]
      : [
          "Ingredient",
          "Current Stock",
          "Consumption Unit",
          "Purchase Unit",
          "Conv. Factor",
          "Reorder Level",
          `Avg Cost (${currency})`,
          `Stock Value (${currency})`,
          "Status",
        ]
  );
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E293B" },
  };
  headerRow.height = 24;

  const statusText: Record<"OK" | "LOW" | "OUT", string> = isAr
    ? { OK: "متوفر", LOW: "منخفض", OUT: "نفد (86)" }
    : { OK: "In Stock", LOW: "Low Stock", OUT: "Out of Stock" };

  const statusColors: Record<"OK" | "LOW" | "OUT", string> = {
    OK: "FFD1FAE5",
    LOW: "FFFEF3C7",
    OUT: "FFFEE2E2",
  };

  for (const r of rows) {
    const dataRow = sheet.addRow([
      r.name,
      r.currentStock,
      r.consumptionUnit,
      r.purchaseUnit,
      r.conversionFactor,
      r.reorderLevel,
      r.averageCost,
      r.stockValue,
      statusText[r.status],
    ]);
    dataRow.getCell(7).numFmt = "#,##0.0000";
    dataRow.getCell(8).numFmt = "#,##0.00";
    dataRow.getCell(9).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: statusColors[r.status] },
    };
  }

  const totalRow = sheet.addRow([
    isAr ? "الإجمالي" : "Total",
    "",
    "",
    "",
    "",
    "",
    "",
    Math.round(totalValue * 100) / 100,
    "",
  ]);
  totalRow.font = { bold: true };
  totalRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE2E8F0" },
  };
  totalRow.getCell(8).numFmt = "#,##0.00";

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
