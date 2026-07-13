import { ForbiddenException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { BranchesService } from "../branches/branches.service";
import { PrismaService } from "../prisma/prisma.service";
import { ensurePosDemoCatalog } from "./pos-catalog.seed";
import { decimalToNumber } from "./pos.utils";

@Injectable()
export class PosCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly branches: BranchesService,
  ) {}

  async getCatalog(tenantId: string, branchId: string) {
    const branchOk = await this.branches.assertBranchInTenant(branchId, tenantId);
    if (!branchOk) throw new ForbiddenException("Sucursal no válida.");

    await this.prisma.$transaction((tx) => ensurePosDemoCatalog(tx, tenantId));

    const [categories, products, stocks, links] = await Promise.all([
      this.prisma.productCategory.findMany({
        where: { tenantId },
        orderBy: { sortOrder: "asc" },
      }),
      this.prisma.product.findMany({
        where: { tenantId, isActive: true },
        orderBy: { name: "asc" },
      }),
      this.prisma.inventoryStock.findMany({
        where: { branchId },
      }),
      this.prisma.productIngredient.findMany({
        where: { product: { tenantId } },
        include: { ingredient: true },
      }),
    ]);

    const stockByIngredient = new Map(stocks.map((s) => [s.ingredientId, s.quantity]));
    const linksByProduct = new Map<string, typeof links>();
    for (const link of links) {
      const list = linksByProduct.get(link.productId) ?? [];
      list.push(link);
      linksByProduct.set(link.productId, list);
    }

    const availableStock = (productId: string, trackStock: boolean): number | null => {
      if (!trackStock) return null;
      const productLinks = linksByProduct.get(productId) ?? [];
      if (productLinks.length === 0) return 0;

      let minServings = Number.POSITIVE_INFINITY;
      for (const link of productLinks) {
        const onHand = stockByIngredient.get(link.ingredientId) ?? new Prisma.Decimal(0);
        const perUnit = link.quantity.toNumber();
        if (perUnit <= 0) continue;
        const servings = Math.floor(onHand.toNumber() / perUnit);
        minServings = Math.min(minServings, servings);
      }
      return minServings === Number.POSITIVE_INFINITY ? 0 : minServings;
    };

    const productRows = products.map((p) => {
      const stock = availableStock(p.id, p.trackStock);
      return {
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.priceCents / 100,
        categoryId: p.categoryId,
        trackStock: p.trackStock,
        stockAvailable: stock,
        outOfStock: stock !== null && stock <= 0,
      };
    });

    const byCategory = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      products: productRows.filter((p) => p.categoryId === cat.id),
    }));

    const uncategorized = productRows.filter((p) => !p.categoryId);
    if (uncategorized.length) {
      byCategory.push({
        id: "_uncategorized",
        name: "Otros",
        slug: "otros",
        products: uncategorized,
      });
    }

    return { categories: byCategory };
  }
}
