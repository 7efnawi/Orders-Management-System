import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getStoreSettings } from "@/services/storeSettings";
import {
  listStaffAdjustments,
  listStaffAttendance,
  listStaffOverview,
} from "@/services/staff";
import { StaffClient } from "@/components/staff/staff-client";

export default async function StaffPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await requirePageUser();
  if (user.role !== "OWNER" && user.role !== "MANAGER") {
    redirect("/");
  }

  const [overview, attendances, adjustments, settings] = await Promise.all([
    listStaffOverview(user.organizationId),
    listStaffAttendance(user.organizationId, 40),
    listStaffAdjustments(user.organizationId),
    getStoreSettings(user.organizationId),
  ]);

  return (
    <StaffClient
      locale={locale}
      currency={settings.currency}
      initialOverview={overview}
      initialAttendances={attendances}
      initialAdjustments={adjustments}
    />
  );
}
