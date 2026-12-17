import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { assertTenantScope } from "@/lib/auth";
import {
  STAFF_PERMISSIONS,
  calculateStaffPayrollSummary,
  calculateWorkedMinutes,
  type StaffPermission,
} from "@/lib/payroll";
import { Role, StaffAdjustmentType } from "@/types/enums";

export interface StaffMemberOverview {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  permissions: StaffPermission[];
  baseSalary: number;
  hourlyRate: number;
  isClockedIn: boolean;
  activeAttendanceId: string | null;
  activeClockInAt: string | null;
  totalShifts: number;
  totalHours: number;
  hourlyEarnings: number;
  bonuses: number;
  advances: number;
  deductions: number;
  netPay: number;
  ordersHandled: number;
}

export interface StaffAttendanceView {
  id: string;
  userId: string;
  userName: string;
  userRole: Role;
  shiftId: string | null;
  clockInAt: string;
  clockOutAt: string | null;
  workedMinutes: number;
  notes: string | null;
}

export interface StaffAdjustmentView {
  id: string;
  userId: string;
  userName: string;
  userRole: Role;
  type: StaffAdjustmentType;
  amount: number;
  reason: string;
  date: string;
  createdByName: string;
  createdAt: string;
}

function getMonthBounds(month?: string): {
  monthLabel: string;
  start: Date;
  end: Date;
} {
  const now = new Date();
  let year = now.getFullYear();
  let monthIdx = now.getMonth();

  if (month && /^\d{4}-\d{2}$/.test(month.trim())) {
    const [y, m] = month.trim().split("-").map(Number);
    if (y >= 2020 && m >= 1 && m <= 12) {
      year = y;
      monthIdx = m - 1;
    }
  }

  const monthLabel = `${year}-${String(monthIdx + 1).padStart(2, "0")}`;
  const start = new Date(Date.UTC(year, monthIdx, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIdx + 1, 1, 0, 0, 0, 0));
  return { monthLabel, start, end };
}

/** Lists active/managed staff with attendance KPIs, custom permissions, and monthly net payroll. */
export async function listStaffOverview(
  organizationId: string,
  month?: string
): Promise<{
  monthLabel: string;
  staff: StaffMemberOverview[];
  stats: {
    totalStaff: number;
    clockedInNow: number;
    totalMonthlyHours: number;
    totalNetPayroll: number;
  };
}> {
  const { monthLabel, start, end } = getMonthBounds(month);

  const [users, attendances, openAttendances, adjustments, orderCounts] =
    await Promise.all([
      prisma.user.findMany({
        where: { organizationId },
        orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          permissions: true,
          baseSalary: true,
          hourlyRate: true,
        },
      }),
      prisma.staffAttendance.findMany({
        where: {
          organizationId,
          clockInAt: { gte: start, lt: end },
        },
        select: {
          userId: true,
          workedMinutes: true,
        },
      }),
      prisma.staffAttendance.findMany({
        where: {
          organizationId,
          clockOutAt: null,
        },
        orderBy: { clockInAt: "desc" },
        select: {
          id: true,
          userId: true,
          clockInAt: true,
        },
      }),
      prisma.staffAdjustment.findMany({
        where: {
          organizationId,
          date: { gte: start, lt: end },
        },
        select: {
          userId: true,
          type: true,
          amount: true,
        },
      }),
      prisma.order.groupBy({
        by: ["cashierId"],
        where: {
          organizationId,
          createdAt: { gte: start, lt: end },
          status: { not: "CANCELLED" },
        },
        _count: { id: true },
      }),
    ]);

  const attByUser = new Map<string, Array<{ workedMinutes: number }>>();
  for (const a of attendances) {
    const arr = attByUser.get(a.userId) ?? [];
    arr.push({ workedMinutes: a.workedMinutes });
    attByUser.set(a.userId, arr);
  }

  const openByUser = new Map<string, { id: string; clockInAt: Date }>();
  for (const oa of openAttendances) {
    if (!openByUser.has(oa.userId)) {
      openByUser.set(oa.userId, { id: oa.id, clockInAt: oa.clockInAt });
    }
  }

  const adjByUser = new Map<
    string,
    Array<{ type: StaffAdjustmentType; amount: number }>
  >();
  for (const adj of adjustments) {
    const arr = adjByUser.get(adj.userId) ?? [];
    arr.push({
      type: adj.type as StaffAdjustmentType,
      amount: Number(adj.amount),
    });
    adjByUser.set(adj.userId, arr);
  }

  const ordersByUser = new Map<string, number>();
  for (const oc of orderCounts) {
    ordersByUser.set(oc.cashierId, oc._count.id);
  }

  const staff: StaffMemberOverview[] = users.map((u) => {
    const summary = calculateStaffPayrollSummary({
      baseSalary: Number(u.baseSalary),
      hourlyRate: Number(u.hourlyRate),
      attendances: attByUser.get(u.id) ?? [],
      adjustments: adjByUser.get(u.id) ?? [],
      ordersHandled: ordersByUser.get(u.id) ?? 0,
    });
    const activeAtt = openByUser.get(u.id);
    const validPerms = (u.permissions ?? []).filter((p): p is StaffPermission =>
      (STAFF_PERMISSIONS as readonly string[]).includes(p)
    );

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role as Role,
      isActive: u.isActive,
      permissions: validPerms,
      baseSalary: Number(u.baseSalary),
      hourlyRate: Number(u.hourlyRate),
      isClockedIn: Boolean(activeAtt),
      activeAttendanceId: activeAtt?.id ?? null,
      activeClockInAt: activeAtt ? activeAtt.clockInAt.toISOString() : null,
      totalShifts: summary.totalShifts,
      totalHours: summary.totalHours,
      hourlyEarnings: summary.hourlyEarnings,
      bonuses: summary.bonuses,
      advances: summary.advances,
      deductions: summary.deductions,
      netPay: summary.netPay,
      ordersHandled: summary.ordersHandled,
    };
  });

  const activeStaff = staff.filter((s) => s.isActive);
  return {
    monthLabel,
    staff,
    stats: {
      totalStaff: activeStaff.length,
      clockedInNow: activeStaff.filter((s) => s.isClockedIn).length,
      totalMonthlyHours:
        Math.round(activeStaff.reduce((s, r) => s + r.totalHours, 0) * 100) / 100,
      totalNetPayroll:
        Math.round(activeStaff.reduce((s, r) => s + r.netPay, 0) * 100) / 100,
    },
  };
}

/** Updates custom capability permissions and base/hourly compensation for a staff user. */
export async function updateStaffCompensationAndPermissions(
  actorUser: { id: string; role: Role; organizationId: string },
  targetUserId: string,
  input: {
    permissions?: string[];
    baseSalary?: number;
    hourlyRate?: number;
  }
) {
  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  assertTenantScope(target?.organizationId, actorUser.organizationId);
  if (!target) throw new Error("USER_NOT_FOUND");

  if (
    actorUser.role === Role.MANAGER &&
    target.role !== Role.CASHIER &&
    target.role !== Role.KITCHEN
  ) {
    throw new Error("FORBIDDEN: Managers can only configure Cashier or Kitchen staff");
  }

  const validPerms = input.permissions
    ? Array.from(
        new Set(
          input.permissions.filter((p) =>
            (STAFF_PERMISSIONS as readonly string[]).includes(p)
          )
        )
      )
    : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    const after = await tx.user.update({
      where: { id: targetUserId },
      data: {
        ...(validPerms !== undefined ? { permissions: validPerms } : {}),
        ...(input.baseSalary !== undefined
          ? { baseSalary: new Prisma.Decimal(Math.max(0, input.baseSalary)) }
          : {}),
        ...(input.hourlyRate !== undefined
          ? { hourlyRate: new Prisma.Decimal(Math.max(0, input.hourlyRate)) }
          : {}),
      },
      select: {
        id: true,
        permissions: true,
        baseSalary: true,
        hourlyRate: true,
      },
    });

    await audit(tx, {
      organizationId: actorUser.organizationId,
      userId: actorUser.id,
      action: "UPDATE",
      entityType: "StaffCompensation",
      entityId: targetUserId,
      oldValue: {
        permissions: target.permissions,
        baseSalary: Number(target.baseSalary),
        hourlyRate: Number(target.hourlyRate),
      },
      newValue: {
        permissions: after.permissions,
        baseSalary: Number(after.baseSalary),
        hourlyRate: Number(after.hourlyRate),
      },
    });

    return after;
  });

  return {
    id: updated.id,
    permissions: updated.permissions as StaffPermission[],
    baseSalary: Number(updated.baseSalary),
    hourlyRate: Number(updated.hourlyRate),
  };
}

/** Clocks a staff member in (optionally linked to an active POS shift), preventing duplicate open logs. */
export async function clockInStaff(
  actorUser: { id: string; role: Role; organizationId: string },
  input: { userId?: string; shiftId?: string | null; notes?: string | null } = {}
): Promise<StaffAttendanceView> {
  const targetUserId = input.userId || actorUser.id;
  if (
    targetUserId !== actorUser.id &&
    actorUser.role !== Role.OWNER &&
    actorUser.role !== Role.MANAGER
  ) {
    throw new Error("FORBIDDEN: Staff can only clock in themselves");
  }

  const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
  assertTenantScope(targetUser?.organizationId, actorUser.organizationId);
  if (!targetUser || !targetUser.isActive) {
    throw new Error("INVALID_USER: Staff member is inactive or not found");
  }

  const alreadyOpen = await prisma.staffAttendance.findFirst({
    where: {
      organizationId: actorUser.organizationId,
      userId: targetUserId,
      clockOutAt: null,
    },
  });
  if (alreadyOpen) {
    throw new Error("INVALID_STATE: Staff member is already clocked in");
  }

  if (input.shiftId) {
    const shift = await prisma.shift.findUnique({ where: { id: input.shiftId } });
    assertTenantScope(shift?.organizationId, actorUser.organizationId);
  }

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.staffAttendance.create({
      data: {
        organizationId: actorUser.organizationId,
        userId: targetUserId,
        shiftId: input.shiftId || null,
        notes: input.notes?.trim() || null,
      },
      include: {
        user: { select: { name: true, role: true } },
      },
    });

    await audit(tx, {
      organizationId: actorUser.organizationId,
      userId: actorUser.id,
      action: "CREATE",
      entityType: "StaffAttendance",
      entityId: row.id,
      newValue: { userId: targetUserId, clockInAt: row.clockInAt.toISOString() },
    });

    return row;
  });

  return {
    id: created.id,
    userId: created.userId,
    userName: created.user.name,
    userRole: created.user.role as Role,
    shiftId: created.shiftId,
    clockInAt: created.clockInAt.toISOString(),
    clockOutAt: null,
    workedMinutes: 0,
    notes: created.notes,
  };
}

/** Closes an active StaffAttendance record and calculates workedMinutes atomically. */
export async function clockOutStaff(
  actorUser: { id: string; role: Role; organizationId: string },
  attendanceId: string,
  notes?: string | null
): Promise<StaffAttendanceView> {
  const existing = await prisma.staffAttendance.findUnique({
    where: { id: attendanceId },
    include: { user: { select: { name: true, role: true } } },
  });
  assertTenantScope(existing?.organizationId, actorUser.organizationId);
  if (!existing) throw new Error("NOT_FOUND: Attendance record not found");

  if (
    existing.userId !== actorUser.id &&
    actorUser.role !== Role.OWNER &&
    actorUser.role !== Role.MANAGER
  ) {
    throw new Error("FORBIDDEN: Staff can only clock out themselves");
  }

  if (existing.clockOutAt) {
    throw new Error("INVALID_STATE: Attendance session is already clocked out");
  }

  const now = new Date();
  const workedMinutes = calculateWorkedMinutes(existing.clockInAt, now);

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.staffAttendance.update({
      where: { id: existing.id },
      data: {
        clockOutAt: now,
        workedMinutes,
        ...(notes !== undefined ? { notes: notes?.trim() || existing.notes } : {}),
      },
      include: { user: { select: { name: true, role: true } } },
    });

    await audit(tx, {
      organizationId: actorUser.organizationId,
      userId: actorUser.id,
      action: "UPDATE",
      entityType: "StaffAttendance",
      entityId: row.id,
      newValue: {
        userId: row.userId,
        clockOutAt: now.toISOString(),
        workedMinutes,
      },
    });

    return row;
  });

  return {
    id: updated.id,
    userId: updated.userId,
    userName: updated.user.name,
    userRole: updated.user.role as Role,
    shiftId: updated.shiftId,
    clockInAt: updated.clockInAt.toISOString(),
    clockOutAt: updated.clockOutAt ? updated.clockOutAt.toISOString() : null,
    workedMinutes: updated.workedMinutes,
    notes: updated.notes,
  };
}

/** Lists recent staff clock-in/clock-out attendance logs for the organization. */
export async function listStaffAttendance(
  organizationId: string,
  limit = 40
): Promise<StaffAttendanceView[]> {
  const rows = await prisma.staffAttendance.findMany({
    where: { organizationId },
    orderBy: { clockInAt: "desc" },
    take: limit,
    include: {
      user: { select: { name: true, role: true } },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    userName: r.user.name,
    userRole: r.user.role as Role,
    shiftId: r.shiftId,
    clockInAt: r.clockInAt.toISOString(),
    clockOutAt: r.clockOutAt ? r.clockOutAt.toISOString() : null,
    workedMinutes: r.workedMinutes,
    notes: r.notes,
  }));
}

/** Lists monthly payroll adjustments (Bonuses, Advances, Deductions). */
export async function listStaffAdjustments(
  organizationId: string,
  month?: string
): Promise<StaffAdjustmentView[]> {
  const { start, end } = getMonthBounds(month);
  const rows = await prisma.staffAdjustment.findMany({
    where: {
      organizationId,
      date: { gte: start, lt: end },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: {
      user: { select: { name: true, role: true } },
      creator: { select: { name: true } },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    userName: r.user.name,
    userRole: r.user.role as Role,
    type: r.type as StaffAdjustmentType,
    amount: Number(r.amount),
    reason: r.reason,
    date: r.date.toISOString().slice(0, 10),
    createdByName: r.creator.name,
    createdAt: r.createdAt.toISOString(),
  }));
}

/** Records a payroll adjustment (BONUS, ADVANCE, DEDUCTION) inside a transaction with AuditLog. */
export async function createStaffAdjustment(
  actorUser: { id: string; role: Role; organizationId: string },
  input: {
    userId: string;
    type: StaffAdjustmentType;
    amount: number;
    reason: string;
    date?: string;
  }
): Promise<StaffAdjustmentView> {
  if (!input.amount || input.amount <= 0) {
    throw new Error("INVALID_AMOUNT: Adjustment amount must be positive");
  }
  if (!input.reason?.trim()) {
    throw new Error("INVALID_REASON: Reason is required for payroll adjustments");
  }

  const target = await prisma.user.findUnique({ where: { id: input.userId } });
  assertTenantScope(target?.organizationId, actorUser.organizationId);
  if (!target) throw new Error("USER_NOT_FOUND");

  const adjDate = input.date ? new Date(`${input.date}T00:00:00.000Z`) : new Date();

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.staffAdjustment.create({
      data: {
        organizationId: actorUser.organizationId,
        userId: input.userId,
        type: input.type,
        amount: new Prisma.Decimal(input.amount),
        reason: input.reason.trim(),
        date: adjDate,
        createdBy: actorUser.id,
      },
      include: {
        user: { select: { name: true, role: true } },
        creator: { select: { name: true } },
      },
    });

    await audit(tx, {
      organizationId: actorUser.organizationId,
      userId: actorUser.id,
      action: "CREATE",
      entityType: "StaffAdjustment",
      entityId: row.id,
      newValue: {
        userId: row.userId,
        type: row.type,
        amount: Number(row.amount),
        reason: row.reason,
      },
    });

    return row;
  });

  return {
    id: created.id,
    userId: created.userId,
    userName: created.user.name,
    userRole: created.user.role as Role,
    type: created.type as StaffAdjustmentType,
    amount: Number(created.amount),
    reason: created.reason,
    date: created.date.toISOString().slice(0, 10),
    createdByName: created.creator.name,
    createdAt: created.createdAt.toISOString(),
  };
}
