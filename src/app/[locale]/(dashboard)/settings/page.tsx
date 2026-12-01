import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getStoreSettings } from "@/services/storeSettings";
import { listBrands } from "@/services/menu";
import { listPlatforms } from "@/services/lookups";
import { SettingsForm } from "@/components/settings/settings-form";

export default async function SettingsPage({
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

  const [settings, brands, platforms] = await Promise.all([
    getStoreSettings(user.organizationId),
    listBrands(user.organizationId, true),
    listPlatforms(user.organizationId, true),
  ]);

  return (
    <SettingsForm
      initialSettings={settings}
      initialBrands={brands}
      initialPlatforms={platforms}
    />
  );
}
