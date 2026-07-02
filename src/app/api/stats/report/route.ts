import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const startDate = url.searchParams.get("startDate");
  const endDate = url.searchParams.get("endDate");
  const productId = url.searchParams.get("productId");

  const where: Record<string, unknown> = {};
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) (where.createdAt as Record<string, unknown>).gte = new Date(startDate);
    if (endDate) (where.createdAt as Record<string, unknown>).lte = new Date(endDate + "T23:59:59.999Z");
  }
  if (productId) where.productId = Number(productId);

  const records = await db.outboundRecord.findMany({
    where,
    include: { product: { select: { id: true, name: true, unit: true } } },
    orderBy: { createdAt: "desc" },
  });

  const byProduct: Record<number, { name: string; unit: string; totalQuantity: number; totalAmount: number }> = {};
  for (const r of records) {
    if (!byProduct[r.productId]) {
      byProduct[r.productId] = {
        name: r.product.name,
        unit: r.product.unit,
        totalQuantity: 0,
        totalAmount: 0,
      };
    }
    byProduct[r.productId].totalQuantity += r.quantity;
    byProduct[r.productId].totalAmount += r.totalPrice;
  }

  const summary = Object.values(byProduct);
  const grandTotal = summary.reduce((sum, s) => sum + s.totalAmount, 0);

  return NextResponse.json({ summary, grandTotal, records });
}
