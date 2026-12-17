import { Role, StaffAdjustmentType } from "@/types/enums";
import { type DecimalLike, roundCurrency, toNumber } from "./closing";

export const STAFF_PERMISSIONS = [
  "MANAGE_INVENTORY",
  "MANAGE_STAFF",
  "MANAGE_WEBHOOKS",
  "VIEW_REPORTS",
  "APPROVE_DISCOUNTS",
  "MANAGE_MENU",
] as const;

export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

/** Checks whether a user holds an operational capability via role baseline or explicit custom grants. */
export function hasPermission(
  user: { role: Role; permissions?: string[] | null },
  permission: StaffPermission
): boolean {
  if (user.role === Role.OWNER || user.role === Role.MANAGER) {
    return true;
  }
  return Boolean(user.permissions?.includes(permission));
}

/** Computes whole non-negative worked minutes between clock-in and clock-out timestamps. */
export function calculateWorkedMinutes(
  clockInAt: Date | string,
  clockOutAt: Date | string
): number {
  const start = clockInAt instanceof Date ? clockInAt : new Date(clockInAt);
  const end = clockOutAt instanceof Date ? clockOutAt : new Date(clockOutAt);
  const diffMs = end.getTime() - start.getTime();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 0;
  return Math.round(diffMs / 60000);
}

export interface StaffPayrollSummary {
  totalShifts: number;
  totalMinutes: number;
  totalHours: number;
  baseSalary: number;
  hourlyEarnings: number;
  bonuses: number;
  advances: number;
  deductions: number;
  netPay: number;
  ordersHandled: number;
}

/** Calculates an employee's monthly compensation breakdown from shifts, hourly rate, and adjustments. */
export function calculateStaffPayrollSummary(params: {
  baseSalary: DecimalLike;
  hourlyRate: DecimalLike;
  attendances: Array<{ workedMinutes: number }>;
  adjustments: Array<{ type: StaffAdjustmentType | string; amount: DecimalLike }>;
  ordersHandled?: number;
}): StaffPayrollSummary {
  const baseSalary = Math.max(0, roundCurrency(toNumber(params.baseSalary)));
  const hourlyRate = Math.max(0, toNumber(params.hourlyRate));

  let totalMinutes = 0;
  for (const att of params.attendances) {
    if (att.workedMinutes > 0) {
      totalMinutes += att.workedMinutes;
    }
  }
  const totalHours = Math.round((totalMinutes / 60) * 100) / 100;
  const hourlyEarnings = roundCurrency((totalMinutes / 60) * hourlyRate);

  let bonuses = 0;
  let advances = 0;
  let deductions = 0;
  for (const adj of params.adjustments) {
    const amt = Math.max(0, toNumber(adj.amount));
    const kind = String(adj.type).toUpperCase();
    if (kind === StaffAdjustmentType.BONUS) {
      bonuses += amt;
    } else if (kind === StaffAdjustmentType.ADVANCE) {
      advances += amt;
    } else if (kind === StaffAdjustmentType.DEDUCTION) {
      deductions += amt;
    }
  }

  const roundedBonuses = roundCurrency(bonuses);
  const roundedAdvances = roundCurrency(advances);
  const roundedDeductions = roundCurrency(deductions);
  const netPay = roundCurrency(
    baseSalary + hourlyEarnings + roundedBonuses - roundedAdvances - roundedDeductions
  );

  return {
    totalShifts: params.attendances.length,
    totalMinutes,
    totalHours,
    baseSalary,
    hourlyEarnings,
    bonuses: roundedBonuses,
    advances: roundedAdvances,
    deductions: roundedDeductions,
    netPay,
    ordersHandled: params.ordersHandled ?? 0,
  };
}
