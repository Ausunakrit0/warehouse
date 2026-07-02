import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const productId = url.searchParams.get("productId");
  const startDate = url.searchParams.get("startDate");
  const endDate = url.searchParams.get("endDate");

  const where: Record<string, unknown> = {};
  if (productId) where.productId = Number(productId);
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) (where.createdAt as Record<string, unknown>).gte = new Date(startDate);
    if (endDate) (where.createdAt as Record<string, unknown>).lte = new Date(endDate + "T23:59:59.999Z");
  }

  const records = await db.outboundRecord.findMany({
    where,
    include: { product: true, operator: { select: { username: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(records);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { productId, quantity, unitPrice, note } = await req.json();

  if (!productId || !quantity || quantity <= 0) {
    return NextResponse.json({ error: "请选择货物并填写有效数量" }, { status: 400 });
  }
  if (!unitPrice || unitPrice < 0) {
    return NextResponse.json({ error: "请填写有效单价" }, { status: 400 });
  }

  const record = await db.$transaction(async (tx: Prisma.TransactionClient) => {
    const product = await tx.product.findUnique({ where: { id: Number(productId) } });
    if (!product) throw new Error("货物不存在");
    if (product.currentStock < Number(quantity)) {
      throw new Error(`库存不足，当前库存: ${product.currentStock}`);
    }

    const r = await tx.outboundRecord.create({
      data: {
        productId: Number(productId),
        quantity: Number(quantity),
        unitPrice: Number(unitPrice),
        totalPrice: Number(quantity) * Number(unitPrice),
        operatorId: session.id,
        note: note || null,
      },
    });

    await tx.product.update({
      where: { id: Number(productId) },
      data: { currentStock: { decrement: Number(quantity) } },
    });

    return r;
  });

  return NextResponse.json(record, { status: 201 });
}
