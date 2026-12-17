import { cache } from "react";
import { redirect } from "next/navigation";
import type { Role } from "@/types/enums";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "./prisma";

// Single Source of Truth لصلاحيات الأدوار وعزل المستأجرين (Multi-Tenant Isolation)

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  permissions?: string[];
  organizationId: string;
  organizationName?: string;
}

export class AuthError extends Error {
  constructor(public code: "UNAUTHENTICATED" | "FORBIDDEN" | "INACTIVE") {
    super(code);
  }
}

/**
 * Enforces strict tenant isolation (fail-closed) before returning or mutating any entity.
 */
export function assertTenantScope(
  resourceOrganizationId: string | null | undefined,
  actorOrganizationId: string
): void {
  if (!resourceOrganizationId) {
    throw new Error("NOT_FOUND: Resource not found");
  }
  if (resourceOrganizationId !== actorOrganizationId) {
    throw new Error("FORBIDDEN: Cross-tenant access denied");
  }
}

let mockSessionUser: SessionUser | null | undefined = undefined;

/** للتحقق البرمجي والاختبارات الآلية — يسمح بمحاكاة جلسة مستخدم محدد */
export function __setMockSessionUser(user: SessionUser | null | undefined) {
  mockSessionUser = user;
}

/** يُخزَّن لكل request — كل استدعاءات نفس الريكويست بتشارك نتيجة واحدة */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (mockSessionUser !== undefined) {
    return mockSessionUser;
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return null;

  const local = await prisma.user.findUnique({
    where: { email: user.email },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      permissions: true,
      isActive: true,
      organizationId: true,
      organization: {
        select: {
          name: true,
          isActive: true,
        },
      },
    },
  });

  if (!local || !local.isActive || !local.organization?.isActive) return null;

  return {
    id: local.id,
    email: local.email,
    name: local.name,
    role: local.role,
    permissions: local.permissions ?? [],
    organizationId: local.organizationId,
    organizationName: local.organization.name,
  };
});

/** للـ API routes — بيرمي AuthError والراوت بيحوّلها 401/403 */
export async function requireRole(...allowed: Role[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthError("UNAUTHENTICATED");
  if (allowed.length > 0 && !allowed.includes(user.role)) throw new AuthError("FORBIDDEN");
  return user;
}

/** للصفحات — بيعمل redirect للـ login بدل exception */
export async function requirePageUser(allowed?: Role[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (allowed && allowed.length > 0 && !allowed.includes(user.role)) {
    if (user.role === "KITCHEN") {
      redirect("/kitchen");
    }
    redirect("/");
  }
  return user;
}
