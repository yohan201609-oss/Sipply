import type { Prisma } from "@prisma/client";

/** Catálogo demo para tenants sin productos (POS operativo desde el primer uso). */
export async function ensurePosDemoCatalog(tx: Prisma.TransactionClient, tenantId: string) {
  const count = await tx.product.count({ where: { tenantId } });
  if (count > 0) return;

  const [bebidas, comidas, postres] = await Promise.all([
    tx.productCategory.create({
      data: { tenantId, name: "Bebidas", slug: "bebidas", sortOrder: 0 },
    }),
    tx.productCategory.create({
      data: { tenantId, name: "Comidas", slug: "comidas", sortOrder: 1 },
    }),
    tx.productCategory.create({
      data: { tenantId, name: "Postres", slug: "postres", sortOrder: 2 },
    }),
  ]);

  await tx.product.createMany({
    data: [
      { tenantId, categoryId: bebidas.id, name: "Café americano", priceCents: 350 },
      { tenantId, categoryId: bebidas.id, name: "Cappuccino", priceCents: 420 },
      { tenantId, categoryId: bebidas.id, name: "Agua mineral", priceCents: 180 },
      { tenantId, categoryId: comidas.id, name: "Tostada con mantequilla", priceCents: 300 },
      { tenantId, categoryId: comidas.id, name: "Croissant", priceCents: 250 },
      { tenantId, categoryId: postres.id, name: "Flan casero", priceCents: 380 },
    ],
  });
}
