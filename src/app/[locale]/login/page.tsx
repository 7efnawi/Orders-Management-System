import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/auth/login-form";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/lib/auth";

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getSessionUser();
  if (user) redirect(user.role === "KITCHEN" ? `/${locale}/kitchen` : "/");
  const tAuth = await getTranslations("auth");

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
      <LoginForm />
      <div className="flex flex-wrap items-center justify-center gap-4">
        <LanguageSwitcher locale={locale} />
        <Link
          href="/landing"
          className="text-sm font-medium text-primary hover:underline min-h-11 inline-flex items-center px-2"
        >
          {tAuth("exploreLanding")}
        </Link>
      </div>
    </main>
  );
}
