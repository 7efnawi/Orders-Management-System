import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Toaster } from "@/components/ui/sonner";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { requirePageUser } from "@/lib/auth";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await requirePageUser();

  // مستخدم المطبخ مقيّد فقط بشاشة المطبخ (KDS) لمنع الاطلاع على لوحات التحكم والماليات
  if (user.role === "KITCHEN") {
    redirect(`/${locale}/kitchen`);
  }

  return (
    <>
      <DashboardHeader user={user} locale={locale} />
      <main className="flex flex-1 flex-col w-full min-w-0">{children}</main>
      <Toaster position="top-center" richColors />
    </>
  );
}
