import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const products = await db.product.findMany({ orderBy: { updatedAt: "desc" } });
  return NextResponse.json(products);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { name, code, unit, unitPrice, alertThreshold } = await req.json();

  if (!name || !unit) {
    return NextResponse.json({ error: "名称和单位不能为空" }, { status: 400 });
  }

  const product = await db.product.create({
    data: {
      name,
      code: code || null,
      unit,
      unitPrice: unitPrice || 0,
      alertThreshold: alertThreshold || 0,
    },
  });

  return NextResponse.json(product, { status: 201 });
}
