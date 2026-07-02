import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [totalProducts, alertProducts, todayInbound, todayOutbound] = await Promise.all([
    db.product.count(),
    db.product.count({
      where: { currentStock: { lte: db.product.fields.alertThreshold } },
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

  const products = await db.product.findMany({
    where: { currentStock: { lte: db.product.fields.alertThreshold } },
    select: { id: true, name: true, unit: true, currentStock: true, alertThreshold: true },
  });

  return NextResponse.json({
    totalProducts,
    alertCount: alertProducts,
    todayInboundCount: todayInbound._sum.quantity || 0,
    todayOutboundAmount: todayOutbound._sum.totalPrice || 0,
    alertProducts: products,
  });
}
