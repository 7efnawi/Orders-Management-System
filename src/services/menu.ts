import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { assertTenantScope } from "@/lib/auth";

// طبقة خدمات المنيو والبراندات — كل كتابة على Brand/Category/Product تمر من هنا (Directives §2)

export interface BrandInput {
  name: string;
  hexColor?: string | null;
  badgeLabel?: string | null;
  isDefault?: boolean;
}

export interface CategoryInput {
  name: string;
  brandId: string;
  sortOrder?: number;
}

export interface ProductInput {
  name: string;
  price: number;
  description?: string | null;
  categoryId: string;
}

export async function listBrands(organizationId: string, includeInactive = false) {
  return prisma.brand.findMany({
    where: {
      organizationId,
      ...(includeInactive ? {} : { isActive: true }),
    },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      hexColor: true,
      badgeLabel: true,
      isDefault: true,
      isActive: true,
    },
  });
}

export async function createBrand(
  userId: string,
  organizationId: string,
  input: BrandInput
) {
  const name = input.name?.trim();
  if (!name) throw new Error("INVALID_NAME: Brand name is required");

  const existing = await prisma.brand.findFirst({
    where: { organizationId, name: { equals: name, mode: "insensitive" } },
  });
  if (existing) throw new Error("DUPLICATE_BRAND: Brand with this name already exists");

  return prisma.$transaction(async (tx) => {
    const created = await tx.brand.create({
      data: {
        organizationId,
        name,
        hexColor: input.hexColor?.trim() || null,
        badgeLabel: input.badgeLabel?.trim() || null,
        isDefault: Boolean(input.isDefault),
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        hexColor: true,
        badgeLabel: true,
        isDefault: true,
        isActive: true,
      },
    });
    await audit(tx, {
      organizationId,
      userId,
      action: "CREATE",
      entityType: "Brand",
      entityId: created.id,
      newValue: { name: created.name, hexColor: created.hexColor, badgeLabel: created.badgeLabel },
    });
    return created;
  });
}

export async function updateBrand(
  userId: string,
  organizationId: string,
  brandId: string,
  data: Partial<BrandInput> & { isActive?: boolean }
) {
  const before = await prisma.brand.findUnique({ where: { id: brandId } });
  assertTenantScope(before?.organizationId, organizationId);
  if (!before) throw new Error("NOT_FOUND");

  const patch: Prisma.BrandUpdateInput = {};
  if (data.name !== undefined) {
    const trimmed = data.name.trim();
    if (!trimmed) throw new Error("INVALID_NAME");
    patch.name = trimmed;
  }
  if (data.hexColor !== undefined) patch.hexColor = data.hexColor?.trim() || null;
  if (data.badgeLabel !== undefined) patch.badgeLabel = data.badgeLabel?.trim() || null;
  if (data.isDefault !== undefined) patch.isDefault = data.isDefault;
  if (data.isActive !== undefined) patch.isActive = data.isActive;

  return prisma.$transaction(async (tx) => {
    const after = await tx.brand.update({
      where: { id: brandId },
      data: patch,
      select: {
        id: true,
        name: true,
        hexColor: true,
        badgeLabel: true,
        isDefault: true,
        isActive: true,
      },
    });
    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "Brand",
      entityId: brandId,
      oldValue: { name: before.name, hexColor: before.hexColor, isActive: before.isActive },
      newValue: { name: after.name, hexColor: after.hexColor, isActive: after.isActive },
    });
    return after;
  });
}

export async function getMenuTree(organizationId: string, brandId: string) {
  return prisma.category.findMany({
    where: { organizationId, brandId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      sortOrder: true,
      isActive: true,
      products: {
        where: { organizationId },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          isActive: true,
        },
      },
    },
  });
}

export async function createCategory(
  userId: string,
  organizationId: string,
  input: CategoryInput
) {
  const brand = await prisma.brand.findUnique({ where: { id: input.brandId } });
  assertTenantScope(brand?.organizationId, organizationId);

  const maxSort = await prisma.category.aggregate({
    where: { organizationId, brandId: input.brandId },
    _max: { sortOrder: true },
  });

  const category = await prisma.$transaction(async (tx) => {
    const created = await tx.category.create({
      data: {
        organizationId,
        name: input.name.trim(),
        brandId: input.brandId,
        sortOrder: input.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
      },
    });
    await audit(tx, {
      organizationId,
      userId,
      action: "CREATE",
      entityType: "Category",
      entityId: created.id,
      newValue: { name: created.name, brandId: created.brandId },
    });
    return created;
  });

  return category;
}

export async function updateCategory(
  userId: string,
  organizationId: string,
  categoryId: string,
  data: { name?: string; sortOrder?: number; isActive?: boolean }
) {
  const before = await prisma.category.findUnique({ where: { id: categoryId } });
  assertTenantScope(before?.organizationId, organizationId);
  if (!before) throw new Error("NOT_FOUND");

  const updated = await prisma.$transaction(async (tx) => {
    const after = await tx.category.update({ where: { id: categoryId }, data });
    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "Category",
      entityId: categoryId,
      oldValue: { name: before.name, sortOrder: before.sortOrder, isActive: before.isActive },
      newValue: { name: after.name, sortOrder: after.sortOrder, isActive: after.isActive },
    });
    return after;
  });

  return updated;
}

/** إعادة ترتيب كاتيجوريات براند كاملة — عملية واحدة ذرية */
export async function reorderCategories(
  userId: string,
  organizationId: string,
  brandId: string,
  orderedIds: string[]
) {
  const brand = await prisma.brand.findUnique({ where: { id: brandId } });
  assertTenantScope(brand?.organizationId, organizationId);

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await tx.category.updateMany({
        where: { id: orderedIds[i], organizationId, brandId },
        data: { sortOrder: i + 1 },
      });
    }
    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "Category",
      entityId: brandId,
      newValue: { reorder: orderedIds },
    });
  });
}

export async function createProduct(
  userId: string,
  organizationId: string,
  input: ProductInput
) {
  if (input.price <= 0) throw new Error("INVALID_PRICE");

  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  assertTenantScope(category?.organizationId, organizationId);

  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        organizationId,
        name: input.name.trim(),
        price: new Prisma.Decimal(input.price),
        description: input.description?.trim() || null,
        categoryId: input.categoryId,
      },
    });
    await audit(tx, {
      organizationId,
      userId,
      action: "CREATE",
      entityType: "Product",
      entityId: created.id,
      newValue: { name: created.name, price: input.price, categoryId: input.categoryId },
    });
    return created;
  });

  return product;
}

export async function updateProduct(
  userId: string,
  organizationId: string,
  productId: string,
  data: { name?: string; price?: number; description?: string | null; categoryId?: string; isActive?: boolean }
) {
  if (data.price !== undefined && data.price <= 0) throw new Error("INVALID_PRICE");

  const before = await prisma.product.findUnique({ where: { id: productId } });
  assertTenantScope(before?.organizationId, organizationId);
  if (!before) throw new Error("NOT_FOUND");

  if (data.categoryId !== undefined) {
    const targetCat = await prisma.category.findUnique({ where: { id: data.categoryId } });
    assertTenantScope(targetCat?.organizationId, organizationId);
  }

  const patch: Prisma.ProductUpdateInput = {};
  if (data.name !== undefined) patch.name = data.name.trim();
  if (data.price !== undefined) patch.price = new Prisma.Decimal(data.price);
  if (data.description !== undefined) patch.description = data.description?.trim() || null;
  if (data.categoryId !== undefined) patch.category = { connect: { id: data.categoryId } };
  if (data.isActive !== undefined) patch.isActive = data.isActive;

  const updated = await prisma.$transaction(async (tx) => {
    const after = await tx.product.update({ where: { id: productId }, data: patch });
    await audit(tx, {
      organizationId,
      userId,
      action: "UPDATE",
      entityType: "Product",
      entityId: productId,
      oldValue: { name: before.name, price: Number(before.price), isActive: before.isActive },
      newValue: { name: after.name, price: Number(after.price), isActive: after.isActive },
    });
    return after;
  });

  if (before.isActive !== updated.isActive) {
    try {
      const { dispatchProductAvailabilityWebhooks } = await import("./webhooks");
      await dispatchProductAvailabilityWebhooks({
        organizationId,
        productId: updated.id,
        productName: updated.name,
        isActive: updated.isActive,
      });
    } catch (err) {
      console.error("[menu:updateProduct:webhook]", err);
    }
  }

  return updated;
}
