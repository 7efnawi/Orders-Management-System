import { setRequestLocale } from "next-intl/server";
import { LandingClient } from "@/components/landing/landing-client";

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <LandingClient locale={locale} />;
}
