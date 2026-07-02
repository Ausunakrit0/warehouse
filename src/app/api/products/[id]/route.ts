import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { id } = await params;
  const { name, code, unit, unitPrice, alertThreshold } = await req.json();

  const existing = await db.product.findUnique({ where: { id: Number(id) } });
  if (!existing) {
    return NextResponse.json({ error: "货物不存在" }, { status: 404 });
  }

  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name;
  if (code !== undefined) data.code = code || null;
  if (unit !== undefined) data.unit = unit;
  if (alertThreshold !== undefined) data.alertThreshold = alertThreshold;
  if (unitPrice !== undefined && session.role === "admin") {
    data.unitPrice = unitPrice;
  }

  const product = await db.product.update({
    where: { id: Number(id) },
    data,
  });

  return NextResponse.json(product);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { id } = await params;
  try {
    await db.product.delete({ where: { id: Number(id) } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "无法删除该货物，请先删除关联的出入库记录" },
      { status: 400 }
    );
  }
}
