import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { Prisma } from "@prisma/client";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { id } = await params;

  const record = await db.outboundRecord.findUnique({ where: { id: Number(id) } });
  if (!record) {
    return NextResponse.json({ error: "记录不存在" }, { status: 404 });
  }

  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.outboundRecord.delete({ where: { id: Number(id) } });
    await tx.product.update({
      where: { id: record.productId },
      data: { currentStock: { increment: record.quantity } },
    });
  });

  return NextResponse.json({ success: true });
}
