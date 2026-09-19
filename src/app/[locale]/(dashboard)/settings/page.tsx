import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getStoreSettings } from "@/services/storeSettings";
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

  const settings = await getStoreSettings();

  return <SettingsForm initialSettings={settings} />;
}
