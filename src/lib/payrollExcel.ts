import ExcelJS from "exceljs";
import type { Role } from "@/types/enums";

export interface PayrollExcelRow {
  name: string;
  role: Role | string;
  totalShifts: number;
  totalHours: number;
  baseSalary: number;
  hourlyEarnings: number;
  bonuses: number;
  advances: number;
  deductions: number;
  netPay: number;
  ordersHandled: number;
}

export interface PayrollExcelOptions {
  monthLabel: string;
  storeName?: string;
  currency?: string;
  isAr?: boolean;
}

/**
 * Generates a native `.xlsx` monthly payroll & attendance summary workbook.
 */
export async function generatePayrollExcelWorkbook(
  rows: PayrollExcelRow[],
  options: PayrollExcelOptions
): Promise<Buffer> {
  const {
    monthLabel,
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
    isAr ? "كشف الرواتب والحضور" : "Monthly Payroll",
    { views: [{ rightToLeft: isAr }] }
  );

  sheet.columns = [
    { key: "name", width: 24 },
    { key: "role", width: 14 },
    { key: "totalShifts", width: 12 },
    { key: "totalHours", width: 14 },
    { key: "ordersHandled", width: 14 },
    { key: "baseSalary", width: 16 },
    { key: "hourlyEarnings", width: 16 },
    { key: "bonuses", width: 14 },
    { key: "advances", width: 14 },
    { key: "deductions", width: 14 },
    { key: "netPay", width: 18 },
  ];

  const titleRow = sheet.addRow([
    isAr
      ? `${storeName} — كشف الرواتب والحضور (${monthLabel}) [${currency}]`
      : `${storeName} — Monthly Payroll & Attendance (${monthLabel}) [${currency}]`,
  ]);
  sheet.mergeCells(1, 1, 1, 11);
  titleRow.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
  titleRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F172A" },
  };
  titleRow.alignment = { horizontal: "center", vertical: "middle" };
  titleRow.height = 30;

  const totalNet = rows.reduce((s, r) => s + r.netPay, 0);
  const totalHours = rows.reduce((s, r) => s + r.totalHours, 0);

  const kpiRow = sheet.addRow([
    isAr ? "عدد الموظفين" : "Staff Count",
    rows.length,
    isAr ? "إجمالي الساعات" : "Total Hours",
    Math.round(totalHours * 100) / 100,
    isAr ? "صافي الرواتب" : "Total Net Payroll",
    Math.round(totalNet * 100) / 100,
    currency,
  ]);
  kpiRow.font = { bold: true, size: 11 };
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
          "الموظف",
          "الدور",
          "الشيفتات",
          "الساعات",
          "الأوردرات",
          "الراتب الأساسي",
          "أجر الساعات",
          "المكافآت",
          "السلف",
          "الخصومات",
          `الصافي (${currency})`,
        ]
      : [
          "Employee",
          "Role",
          "Shifts",
          "Hours",
          "Orders",
          "Base Salary",
          "Hourly Pay",
          "Bonuses",
          "Advances",
          "Deductions",
          `Net Pay (${currency})`,
        ]
  );
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E293B" },
  };
  headerRow.height = 24;

  for (const r of rows) {
    const row = sheet.addRow([
      r.name,
      r.role,
      r.totalShifts,
      r.totalHours,
      r.ordersHandled,
      r.baseSalary,
      r.hourlyEarnings,
      r.bonuses,
      r.advances,
      r.deductions,
      r.netPay,
    ]);
    for (let colIdx = 6; colIdx <= 11; colIdx++) {
      row.getCell(colIdx).numFmt = "#,##0.00";
    }
    row.getCell(11).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFD1FAE5" },
    };
  }

  const totalRow = sheet.addRow([
    isAr ? "الإجمالي" : "Total",
    "",
    rows.reduce((s, r) => s + r.totalShifts, 0),
    Math.round(totalHours * 100) / 100,
    rows.reduce((s, r) => s + r.ordersHandled, 0),
    rows.reduce((s, r) => s + r.baseSalary, 0),
    rows.reduce((s, r) => s + r.hourlyEarnings, 0),
    rows.reduce((s, r) => s + r.bonuses, 0),
    rows.reduce((s, r) => s + r.advances, 0),
    rows.reduce((s, r) => s + r.deductions, 0),
    Math.round(totalNet * 100) / 100,
  ]);
  totalRow.font = { bold: true };
  totalRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE2E8F0" },
  };
  for (let colIdx = 6; colIdx <= 11; colIdx++) {
    totalRow.getCell(colIdx).numFmt = "#,##0.00";
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
