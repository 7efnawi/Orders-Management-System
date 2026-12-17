import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listBrands } from "@/services/menu";
import {
  listChannelWebhookConfigs,
  listProductMappings,
  listWebhookLogs,
} from "@/services/webhooks";
import { WebhooksClient } from "@/components/webhooks/webhooks-client";

export default async function WebhooksPage({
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

  const [configs, mappings, initialLogs, brands, rawProducts] = await Promise.all([
    listChannelWebhookConfigs(user.organizationId),
    listProductMappings(user.organizationId, { includeInactive: true }),
    listWebhookLogs(user.organizationId, { page: 1, pageSize: 25 }),
    listBrands(user.organizationId, false),
    prisma.product.findMany({
      where: { organizationId: user.organizationId, isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        price: true,
        category: { select: { name: true, brand: { select: { name: true } } } },
      },
    }),
  ]);

  const products = rawProducts.map((p) => ({
    id: p.id,
    name: p.name,
    price: Number(p.price),
    categoryName: p.category.name,
    brandName: p.category.brand.name,
  }));

  return (
    <WebhooksClient
      initialConfigs={configs}
      initialMappings={mappings}
      initialLogsData={initialLogs}
      brands={brands.map((b) => ({ id: b.id, name: b.name }))}
      products={products}
    />
  );
}
