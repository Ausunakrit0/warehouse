import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { currentPassword, newPassword } = await req.json();

  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: "请填写当前密码和新密码" }, { status: 400 });
  }

  if (newPassword.length < 6) {
    return NextResponse.json({ error: "新密码至少6位" }, { status: 400 });
  }

  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "当前密码错误" }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.user.update({
    where: { id: session.id },
    data: { passwordHash },
  });

  return NextResponse.json({ success: true });
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const records = await db.outboundRecord.findMany({
    include: { product: true, operator: { select: { username: true } } },
    orderBy: { createdAt: "desc" },
  });

  const csvRows = [
    "\uFEFF货物名称,数量,单价,总价,操作人,备注,时间",
    ...records.map(
      (r: {
        product: { name: string };
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        operator: { username: string };
        note: string | null;
        createdAt: Date;
      }) =>
      [
        r.product.name,
        r.quantity,
        r.unitPrice.toFixed(2),
        r.totalPrice.toFixed(2),
        r.operator.username,
        r.note || "",
        new Date(r.createdAt).toLocaleString("zh-CN"),
      ].join(",")
    ),
  ];

  return new NextResponse(csvRows.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=outbound-records.csv",
    },
  });
}
