import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [totalProducts, allProducts, todayInbound, todayOutbound] = await Promise.all([
    db.product.count(),
    db.product.findMany({
      select: { id: true, name: true, unit: true, currentStock: true, alertThreshold: true },
    }),
    db.inboundRecord.aggregate({
      where: { createdAt: { gte: today } },
      _sum: { quantity: true },
    }),
    db.outboundRecord.aggregate({
      where: { createdAt: { gte: today } },
      _sum: { totalPrice: true },
    }),
  ]);

  const alertProducts = allProducts.filter(
    (p: { currentStock: number; alertThreshold: number }) =>
      p.currentStock <= p.alertThreshold
  );

  return NextResponse.json({
    totalProducts,
    alertCount: alertProducts.length,
    todayInboundCount: todayInbound._sum.quantity || 0,
    todayOutboundAmount: todayOutbound._sum.totalPrice || 0,
    alertProducts,
  });
}
