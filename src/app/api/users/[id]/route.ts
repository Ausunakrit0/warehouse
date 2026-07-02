import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { id } = await params;

  if (Number(id) === session.id) {
    return NextResponse.json({ error: "不能删除自己" }, { status: 400 });
  }

  await db.user.delete({ where: { id: Number(id) } });
  return NextResponse.json({ success: true });
}
