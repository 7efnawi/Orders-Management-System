import { setRequestLocale } from "next-intl/server";
import { requirePageUser } from "@/lib/auth";
import { listBrands } from "@/services/menu";
import { KitchenScreen } from "@/components/kitchen/kitchen-screen";

export const metadata = {
  title: "Kitchen Display System (KDS) — شاشة المطبخ",
};

export default async function KitchenPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // حماية الصفحة: مسموح فقط للمطبخ، والمالك، والمدير
  const user = await requirePageUser(["KITCHEN", "OWNER", "MANAGER"]);

  const brands = await listBrands(user.organizationId);

  return <KitchenScreen initialBrands={brands} user={user} />;
}
