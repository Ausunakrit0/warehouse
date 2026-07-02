# 仓库管理系统 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a warehouse management web app + PWA for small teams (3-10 users) to track product inventory, inbound/outbound records, pricing, and statistics.

**Architecture:** Next.js 15 App Router monolith — API routes in `src/app/api/`, pages in `src/app/`, all sharing a single Prisma SQLite database. JWT-based auth with httpOnly cookies. shadcn/ui components with Tailwind CSS.

**Tech Stack:** Next.js 15, TypeScript, Prisma 5, SQLite, shadcn/ui, Tailwind CSS, React Hook Form + Zod, TanStack Table, Recharts, jose (JWT), next-pwa

---

## File Map

```
warehouse/
├── prisma/
│   ├── schema.prisma          # Data model
│   └── seed.ts                # Seed admin user
├── src/
│   ├── middleware.ts           # Auth guard for protected routes
│   ├── app/
│   │   ├── globals.css         # Tailwind directives + shadcn vars
│   │   ├── layout.tsx          # Root layout (sidebar for auth'd, blank for login)
│   │   ├── page.tsx            # Dashboard
│   │   ├── login/
│   │   │   └── page.tsx        # Login form
│   │   ├── products/
│   │   │   └── page.tsx        # Product CRUD table
│   │   ├── inbound/
│   │   │   └── page.tsx        # Inbound records + form
│   │   ├── outbound/
│   │   │   └── page.tsx        # Outbound records + form
│   │   ├── stats/
│   │   │   └── page.tsx        # Statistics with filters + chart + table
│   │   ├── users/
│   │   │   └── page.tsx        # User management (admin only)
│   │   ├── settings/
│   │   │   └── page.tsx        # Change password, data export
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── login/route.ts
│   │       │   ├── logout/route.ts
│   │       │   └── me/route.ts
│   │       ├── products/
│   │       │   ├── route.ts
│   │       │   └── [id]/route.ts
│   │       ├── inbound/route.ts
│   │       ├── outbound/route.ts
│   │       ├── stats/
│   │       │   ├── overview/route.ts
│   │       │   └── report/route.ts
│   │       ├── users/
│   │       │   ├── route.ts
│   │       │   └── [id]/route.ts
│   │       └── settings/route.ts
│   ├── components/
│   │   ├── sidebar.tsx
│   │   ├── sidebar-mobile.tsx
│   │   ├── product-dialog.tsx
│   │   ├── inbound-dialog.tsx
│   │   ├── outbound-dialog.tsx
│   │   ├── user-dialog.tsx
│   │   ├── change-password-dialog.tsx
│   │   ├── delete-confirm.tsx
│   │   └── ui/                  # shadcn/ui generated components
│   ├── lib/
│   │   ├── auth.ts              # signToken, verifyToken, getSession
│   │   ├── db.ts                # Prisma client singleton
│   │   └── utils.ts             # formatCurrency, formatDate
│   └── hooks/
│       └── use-mobile.ts        # Mobile detection hook
├── public/
│   ├── manifest.json
│   └── icons/
│       ├── icon-192.png
│       └── icon-512.png
├── next.config.ts
├── tailwind.config.ts
├── package.json
└── tsconfig.json
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`, `src/app/globals.css`

- [ ] **Step 1: Create Next.js project**

Run:
```bash
cd "E:/仓库管理" && npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-turbopack --use-npm
```

Expected: Project scaffolded successfully. Ignore warnings about existing files — choose to overwrite.

- [ ] **Step 2: Install core dependencies**

Run:
```bash
cd "E:/仓库管理" && npm install prisma @prisma/client jose zod react-hook-form @hookform/resolvers @tanstack/react-table recharts next-pwa bcryptjs
```

- [ ] **Step 3: Install dev dependencies**

Run:
```bash
cd "E:/仓库管理" && npm install -D @types/bcryptjs ts-node
```

- [ ] **Step 4: Install shadcn/ui**

Run:
```bash
cd "E:/仓库管理" && npx shadcn@latest init -d --force
```

- [ ] **Step 5: Add shadcn components**

Run:
```bash
cd "E:/仓库管理" && npx shadcn@latest add button input label card table dialog select form dropdown-menu avatar separator sheet badge toast sonner tabs
```

- [ ] **Step 6: Initialize Prisma**

Run:
```bash
cd "E:/仓库管理" && npx prisma init --datasource-provider sqlite
```

Expected: Creates `prisma/schema.prisma` and `.env` with DATABASE_URL.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "chore: scaffold project with Next.js, Prisma, shadcn/ui"
```

---

### Task 2: Prisma Schema & Database

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/seed.ts`, `src/lib/db.ts`

- [ ] **Step 1: Write Prisma schema**

Replace `prisma/schema.prisma` content:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id           Int              @id @default(autoincrement())
  username     String           @unique
  passwordHash String
  role         String           @default("staff")
  createdAt    DateTime         @default(now())
  inboundRecords  InboundRecord[]
  outboundRecords OutboundRecord[]
}

model Product {
  id             Int              @id @default(autoincrement())
  name           String
  code           String?
  unit           String
  unitPrice      Float            @default(0)
  alertThreshold Float            @default(0)
  currentStock   Float            @default(0)
  createdAt      DateTime         @default(now())
  updatedAt      DateTime         @updatedAt
  inboundRecords  InboundRecord[]
  outboundRecords OutboundRecord[]
}

model InboundRecord {
  id        Int      @id @default(autoincrement())
  productId Int
  quantity  Float
  operatorId Int
  note      String?
  createdAt DateTime @default(now())
  product   Product  @relation(fields: [productId], references: [id])
  operator  User     @relation(fields: [operatorId], references: [id])
}

model OutboundRecord {
  id         Int      @id @default(autoincrement())
  productId  Int
  quantity   Float
  unitPrice  Float
  totalPrice Float
  operatorId Int
  note       String?
  createdAt  DateTime @default(now())
  product    Product  @relation(fields: [productId], references: [id])
  operator   User     @relation(fields: [operatorId], references: [id])
}
```

- [ ] **Step 2: Run migration**

```bash
cd "E:/仓库管理" && npx prisma migrate dev --name init
```

Expected: "Your database is now in sync with your schema."

- [ ] **Step 3: Create db.ts singleton**

Create `src/lib/db.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const db = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
```

- [ ] **Step 4: Create seed script**

Create `prisma/seed.ts`:

```typescript
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash("admin123", 10);

  await db.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash: hash,
      role: "admin",
    },
  });

  console.log("Seed completed: admin user created");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
```

- [ ] **Step 5: Add seed config to package.json**

Read `package.json`, then add after `"devDependencies"`:

```json
"prisma": {
  "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
}
```

- [ ] **Step 6: Run seed**

```bash
cd "E:/仓库管理" && npx prisma db seed
```

Expected: "Seed completed: admin user created"

- [ ] **Step 7: Commit**

```bash
git add prisma/schema.prisma prisma/migrations prisma/seed.ts src/lib/db.ts package.json && git commit -m "feat: add Prisma schema, migration, seed, and db client"
```

---

### Task 3: Auth Library

**Files:**
- Create: `src/lib/auth.ts`

- [ ] **Step 1: Create auth library**

Create `src/lib/auth.ts`:

```typescript
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "./db";

const secret = new TextEncoder().encode(process.env.JWT_SECRET || "warehouse-secret-change-in-production");
const COOKIE_NAME = "token";

export async function signToken(userId: number, role: string) {
  const token = await new SignJWT({ sub: String(userId), role })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return token;
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    const userId = Number(payload.sub);
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, role: true },
    });
    return user;
  } catch {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
```

- [ ] **Step 2: Add util functions to existing utils file**

Modify `src/lib/utils.ts` — shadcn/ui init already created this file with the `cn` function. Append the following at the end of the file:

```typescript
export function formatCurrency(value: number): string {
  return `¥${value.toFixed(2)}`;
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
```

- [ ] **Step 3: Set environment variable**

Read `.env` and append:

```
JWT_SECRET=warehouse-jwt-secret-2026
```

- [ ] **Step 4: Commit**

```bash
git add src/lib/auth.ts src/lib/utils.ts .env && git commit -m "feat: add auth library and utils"
```

---

### Task 4: Auth API Routes

**Files:**
- Create: `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/me/route.ts`

- [ ] **Step 1: Login route**

Create `src/app/api/auth/login/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { signToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();

  if (!username || !password) {
    return NextResponse.json({ error: "请输入用户名和密码" }, { status: 400 });
  }

  const user = await db.user.findUnique({ where: { username } });
  if (!user) {
    return NextResponse.json({ error: "用户名或密码错误" }, { status: 401 });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "用户名或密码错误" }, { status: 401 });
  }

  await signToken(user.id, user.role);

  return NextResponse.json({
    id: user.id,
    username: user.username,
    role: user.role,
  });
}
```

- [ ] **Step 2: Logout route**

Create `src/app/api/auth/logout/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { clearSession } from "@/lib/auth";

export async function POST() {
  await clearSession();
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 3: Me route**

Create `src/app/api/auth/me/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user) {
    return NextResponse.json(null, { status: 401 });
  }
  return NextResponse.json(user);
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/api/auth && git commit -m "feat: add auth API routes (login, logout, me)"
```

---

### Task 5: Middleware

**Files:**
- Create: `src/middleware.ts`

- [ ] **Step 1: Create auth middleware**

Create `src/middleware.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.JWT_SECRET || "warehouse-secret-change-in-production");

const publicPaths = ["/login", "/api/auth/login"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (publicPaths.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const token = req.cookies.get("token")?.value;
  if (!token) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    await jwtVerify(token, secret);
    return NextResponse.next();
  } catch {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "登录已过期" }, { status: 401 });
    }
    const res = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.delete("token");
    return res;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.json|icons).*)"],
};
```

- [ ] **Step 2: Commit**

```bash
git add src/middleware.ts && git commit -m "feat: add JWT auth middleware"
```

---

### Task 6: Login Page & Root Layout

**Files:**
- Create: `src/app/login/page.tsx`, `src/components/sidebar.tsx`, `src/components/sidebar-mobile.tsx`, `src/hooks/use-mobile.ts`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Create useMobile hook**

Create `src/hooks/use-mobile.ts`:

```typescript
"use client";

import { useState, useEffect } from "react";

export function useMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return isMobile;
}
```

- [ ] **Step 2: Create login page**

Create `src/app/login/page.tsx`:

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error);
        return;
      }
      toast.success("登录成功");
      router.push("/");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <Card className="w-[400px]">
        <CardHeader>
          <CardTitle className="text-2xl text-center">仓库管理系统</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">用户名</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="请输入用户名"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码"
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "登录中..." : "登录"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Create sidebar component**

Create `src/components/sidebar.tsx`:

```typescript
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  Users,
  Settings,
  LogOut,
} from "lucide-react";

const links = [
  { href: "/", label: "仪表盘", icon: LayoutDashboard },
  { href: "/products", label: "货物管理", icon: Package },
  { href: "/inbound", label: "入库记录", icon: ArrowDownToLine },
  { href: "/outbound", label: "出库记录", icon: ArrowUpFromLine },
  { href: "/stats", label: "统计分析", icon: BarChart3 },
  { href: "/users", label: "用户管理", icon: Users, adminOnly: true },
  { href: "/settings", label: "系统设置", icon: Settings },
];

export function Sidebar({ role, username }: { role: string; username: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white w-56">
      <div className="p-4 border-b border-slate-700">
        <h1 className="text-lg font-bold">仓库管理系统</h1>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {links
          .filter((l) => !l.adminOnly || role === "admin")
          .map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                  pathname === link.href
                    ? "bg-slate-700 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
      </nav>
      <div className="p-4 border-t border-slate-700 space-y-2">
        <p className="text-sm text-slate-400">{username}</p>
        <Button
          variant="ghost"
          size="sm"
          className="text-slate-400 hover:text-white w-full justify-start"
          onClick={logout}
        >
          <LogOut className="h-4 w-4 mr-2" />
          退出登录
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create mobile sidebar**

Create `src/components/sidebar-mobile.tsx`:

```typescript
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  Users,
  Settings,
} from "lucide-react";

const links = [
  { href: "/", label: "仪表盘", icon: LayoutDashboard },
  { href: "/products", label: "货物", icon: Package },
  { href: "/inbound", label: "入库", icon: ArrowDownToLine },
  { href: "/outbound", label: "出库", icon: ArrowUpFromLine },
  { href: "/stats", label: "统计", icon: BarChart3 },
  { href: "/users", label: "用户", icon: Users },
  { href: "/settings", label: "设置", icon: Settings },
];

export function MobileSidebar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex justify-around py-1 z-50 md:hidden">
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex flex-col items-center gap-0.5 px-2 py-1 text-xs rounded-md transition-colors",
              pathname === link.href
                ? "text-blue-600"
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            <Icon className="h-5 w-5" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
```

- [ ] **Step 5: Create base layout**

Create `src/app/layout.tsx` (replace existing):

```typescript
import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "仓库管理系统",
  description: "仓库出入库管理系统",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add src/hooks src/app/login src/components/sidebar.tsx src/components/sidebar-mobile.tsx src/app/layout.tsx && git commit -m "feat: add login page, sidebar, and root layout"
```

---

### Task 7: Products API

**Files:**
- Create: `src/app/api/products/route.ts`, `src/app/api/products/[id]/route.ts`

- [ ] **Step 1: Products list + create route**

Create `src/app/api/products/route.ts`:

```typescript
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
```

- [ ] **Step 2: Product update + delete route**

Create `src/app/api/products/[id]/route.ts`:

```typescript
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
  await db.product.delete({ where: { id: Number(id) } });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/products && git commit -m "feat: add products CRUD API"
```

---

### Task 8: Products Page

**Files:**
- Create: `src/app/products/page.tsx`, `src/components/product-dialog.tsx`, `src/components/delete-confirm.tsx`

- [ ] **Step 1: Create delete confirm dialog**

Create `src/components/delete-confirm.tsx`:

```typescript
"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
}

export function DeleteConfirm({
  open,
  onOpenChange,
  onConfirm,
  title = "确认删除",
  description = "此操作不可撤销，确定要删除吗？",
}: Props) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-red-600 hover:bg-red-700">
            删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

- [ ] **Step 2: Create product dialog**

Create `src/components/product-dialog.tsx`:

```typescript
"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  name: z.string().min(1, "名称不能为空"),
  code: z.string().optional(),
  unit: z.string().min(1, "单位不能为空"),
  unitPrice: z.coerce.number().min(0, "单价不能为负"),
  alertThreshold: z.coerce.number().min(0, "阈值不能为负"),
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: FormData) => void;
  defaultValues?: FormData;
  isAdmin: boolean;
}

export function ProductDialog({ open, onOpenChange, onSave, defaultValues, isAdmin }: Props) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues || { name: "", code: "", unit: "", unitPrice: 0, alertThreshold: 0 },
  });

  useEffect(() => {
    if (open) {
      reset(defaultValues || { name: "", code: "", unit: "", unitPrice: 0, alertThreshold: 0 });
    }
  }, [open, defaultValues, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{defaultValues ? "编辑货物" : "新增货物"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSave)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">名称 *</Label>
            <Input id="name" {...register("name")} />
            {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="code">编号</Label>
            <Input id="code" {...register("code")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="unit">计量单位 *</Label>
            <Input id="unit" {...register("unit")} placeholder="件、kg、吨、箱..." />
            {errors.unit && <p className="text-sm text-red-500">{errors.unit.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="unitPrice">
              默认单价 (元) {!isAdmin && <span className="text-muted-foreground text-xs">仅管理员可修改</span>}
            </Label>
            <Input id="unitPrice" type="number" step="0.01" {...register("unitPrice")} disabled={!isAdmin} />
            {errors.unitPrice && <p className="text-sm text-red-500">{errors.unitPrice.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="alertThreshold">预警阈值 (库存低于此值时提醒)</Label>
            <Input id="alertThreshold" type="number" step="0.01" {...register("alertThreshold")} />
          </div>
          <Button type="submit" className="w-full">保存</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 3: Create products page**

Create `src/app/products/page.tsx`:

```typescript
"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar-mobile";
import { ProductDialog } from "@/components/product-dialog";
import { DeleteConfirm } from "@/components/delete-confirm";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { Pencil, Trash2, Plus } from "lucide-react";

interface Product {
  id: number;
  name: string;
  code: string | null;
  unit: string;
  unitPrice: number;
  alertThreshold: number;
  currentStock: number;
  createdAt: string;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  const fetchProducts = useCallback(async () => {
    const res = await fetch("/api/products");
    if (res.ok) setProducts(await res.json());
  }, []);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.ok && r.json().then(setUser));
    fetchProducts();
  }, [fetchProducts]);

  async function handleSave(data: Record<string, unknown>) {
    const url = editing ? `/api/products/${editing.id}` : "/api/products";
    const method = editing ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error((await res.json()).error);
      return;
    }
    toast.success(editing ? "货物已更新" : "货物已添加");
    setDialogOpen(false);
    setEditing(null);
    fetchProducts();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/products/${deleteTarget.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error((await res.json()).error);
      return;
    }
    toast.success("货物已删除");
    setDeleteTarget(null);
    fetchProducts();
  }

  if (!user) return null;

  return (
    <div className="flex h-screen">
      <Sidebar role={user.role} username={user.username} />
      <div className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>货物管理</CardTitle>
            <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />新增货物
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>名称</TableHead>
                  <TableHead>编号</TableHead>
                  <TableHead>单位</TableHead>
                  <TableHead className="text-right">默认单价</TableHead>
                  <TableHead className="text-right">当前库存</TableHead>
                  <TableHead>更新时间</TableHead>
                  <TableHead className="w-24">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id} className={p.currentStock <= p.alertThreshold ? "bg-red-50" : ""}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{p.code || "-"}</TableCell>
                    <TableCell>{p.unit}</TableCell>
                    <TableCell className="text-right">{formatCurrency(p.unitPrice)}</TableCell>
                    <TableCell className="text-right">{p.currentStock}</TableCell>
                    <TableCell>{formatDate(p.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { setEditing(p); setDialogOpen(true); }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {user.role === "admin" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteTarget(p)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <ProductDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onSave={handleSave}
          defaultValues={editing ? {
            name: editing.name,
            code: editing.code || "",
            unit: editing.unit,
            unitPrice: editing.unitPrice,
            alertThreshold: editing.alertThreshold,
          } : undefined}
          isAdmin={user.role === "admin"}
        />

        <DeleteConfirm
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          description={`确定要删除货物「${deleteTarget?.name}」吗？`}
        />

        <MobileSidebar />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/delete-confirm.tsx src/components/product-dialog.tsx src/app/products && git commit -m "feat: add products management page"
```

---

### Task 9: Inbound API & Page

**Files:**
- Create: `src/app/api/inbound/route.ts`, `src/app/inbound/page.tsx`, `src/components/inbound-dialog.tsx`

- [ ] **Step 1: Inbound API**

Create `src/app/api/inbound/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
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

  const records = await db.inboundRecord.findMany({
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

  const { productId, quantity, note } = await req.json();

  if (!productId || !quantity || quantity <= 0) {
    return NextResponse.json({ error: "请选择货物并填写有效数量" }, { status: 400 });
  }

  const record = await db.$transaction(async (tx) => {
    const r = await tx.inboundRecord.create({
      data: {
        productId: Number(productId),
        quantity: Number(quantity),
        operatorId: session.id,
        note: note || null,
      },
    });

    await tx.product.update({
      where: { id: Number(productId) },
      data: { currentStock: { increment: Number(quantity) } },
    });

    return r;
  });

  return NextResponse.json(record, { status: 201 });
}
```

- [ ] **Step 2: Inbound dialog**

Create `src/components/inbound-dialog.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const schema = z.object({
  productId: z.string().min(1, "请选择货物"),
  quantity: z.coerce.number().positive("数量必须大于0"),
  note: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface Product {
  id: number;
  name: string;
  unit: string;
  currentStock: number;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: FormData) => void;
}

export function InboundDialog({ open, onOpenChange, onSave }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { productId: "", quantity: 0, note: "" },
  });

  useEffect(() => {
    if (open) {
      fetch("/api/products").then((r) => r.json()).then(setProducts);
      reset({ productId: "", quantity: 0, note: "" });
    }
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新增入库</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSave)} className="space-y-4">
          <div className="space-y-2">
            <Label>货物 *</Label>
            <Select onValueChange={(v) => setValue("productId", v)}>
              <SelectTrigger>
                <SelectValue placeholder="选择货物" />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name} (当前库存: {p.currentStock} {p.unit})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.productId && <p className="text-sm text-red-500">{errors.productId.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="quantity">数量 *</Label>
            <Input id="quantity" type="number" step="0.01" {...register("quantity")} />
            {errors.quantity && <p className="text-sm text-red-500">{errors.quantity.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">备注</Label>
            <Input id="note" {...register("note")} />
          </div>
          <Button type="submit" className="w-full">确认入库</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 3: Inbound page**

Create `src/app/inbound/page.tsx`:

```typescript
"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar-mobile";
import { InboundDialog } from "@/components/inbound-dialog";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { Plus } from "lucide-react";

interface InboundRecord {
  id: number;
  productId: number;
  quantity: number;
  note: string | null;
  createdAt: string;
  product: { id: number; name: string; unit: string };
  operator: { username: string };
}

interface Product {
  id: number;
  name: string;
}

export default function InboundPage() {
  const [records, setRecords] = useState<InboundRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filterProduct, setFilterProduct] = useState("");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  const fetchRecords = useCallback(async () => {
    const params = new URLSearchParams();
    if (filterProduct) params.set("productId", filterProduct);
    if (filterStart) params.set("startDate", filterStart);
    if (filterEnd) params.set("endDate", filterEnd);
    const res = await fetch(`/api/inbound?${params}`);
    if (res.ok) setRecords(await res.json());
  }, [filterProduct, filterStart, filterEnd]);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.ok && r.json().then(setUser));
    fetch("/api/products").then((r) => r.json()).then(setProducts);
  }, []);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  async function handleSave(data: Record<string, unknown>) {
    const res = await fetch("/api/inbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error((await res.json()).error);
      return;
    }
    toast.success("入库成功");
    setDialogOpen(false);
    fetchRecords();
  }

  if (!user) return null;

  return (
    <div className="flex h-screen">
      <Sidebar role={user.role} username={user.username} />
      <div className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>入库记录</CardTitle>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />新增入库
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4 flex-wrap">
              <div className="space-y-1">
                <Label>货物筛选</Label>
                <Select value={filterProduct} onValueChange={setFilterProduct}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="全部" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部</SelectItem>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>开始日期</Label>
                <Input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)} className="w-40" />
              </div>
              <div className="space-y-1">
                <Label>结束日期</Label>
                <Input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)} className="w-40" />
              </div>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>时间</TableHead>
                  <TableHead>货物</TableHead>
                  <TableHead className="text-right">数量</TableHead>
                  <TableHead>操作人</TableHead>
                  <TableHead>备注</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{formatDate(r.createdAt)}</TableCell>
                    <TableCell className="font-medium">{r.product.name}</TableCell>
                    <TableCell className="text-right">{r.quantity} {r.product.unit}</TableCell>
                    <TableCell>{r.operator.username}</TableCell>
                    <TableCell>{r.note || "-"}</TableCell>
                  </TableRow>
                ))}
                {records.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      暂无记录
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <InboundDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onSave={handleSave}
        />

        <MobileSidebar />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/api/inbound src/components/inbound-dialog.tsx src/app/inbound && git commit -m "feat: add inbound API and page"
```

---

### Task 10: Outbound API & Page

**Files:**
- Create: `src/app/api/outbound/route.ts`, `src/app/outbound/page.tsx`, `src/components/outbound-dialog.tsx`

- [ ] **Step 1: Outbound API**

Create `src/app/api/outbound/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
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

  if (!productId || !quantity || quantity <= 0 || unitPrice == null) {
    return NextResponse.json({ error: "请完整填写货物、数量和单价" }, { status: 400 });
  }

  const product = await db.product.findUnique({ where: { id: Number(productId) } });
  if (!product) {
    return NextResponse.json({ error: "货物不存在" }, { status: 404 });
  }
  if (product.currentStock < Number(quantity)) {
    return NextResponse.json({ error: `库存不足 (当前库存: ${product.currentStock} ${product.unit})` }, { status: 400 });
  }

  const totalPrice = Number(quantity) * Number(unitPrice);

  const record = await db.$transaction(async (tx) => {
    const r = await tx.outboundRecord.create({
      data: {
        productId: Number(productId),
        quantity: Number(quantity),
        unitPrice: Number(unitPrice),
        totalPrice,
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
```

- [ ] **Step 2: Outbound dialog**

Create `src/components/outbound-dialog.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

const schema = z.object({
  productId: z.string().min(1, "请选择货物"),
  quantity: z.coerce.number().positive("数量必须大于0"),
  unitPrice: z.coerce.number().min(0, "单价不能为负"),
  note: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface Product {
  id: number;
  name: string;
  unit: string;
  unitPrice: number;
  currentStock: number;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: FormData) => void;
}

export function OutboundDialog({ open, onOpenChange, onSave }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { productId: "", quantity: 0, unitPrice: 0, note: "" },
  });

  const selectedId = watch("productId");
  const qty = watch("quantity") || 0;
  const price = watch("unitPrice") || 0;

  useEffect(() => {
    if (open) {
      fetch("/api/products").then((r) => r.json()).then(setProducts);
      reset({ productId: "", quantity: 0, unitPrice: 0, note: "" });
    }
  }, [open, reset]);

  useEffect(() => {
    if (selectedId) {
      const p = products.find((p) => p.id === Number(selectedId));
      if (p) setValue("unitPrice", p.unitPrice);
    }
  }, [selectedId, products, setValue]);

  const selectedProduct = products.find((p) => p.id === Number(selectedId));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新增出库</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSave)} className="space-y-4">
          <div className="space-y-2">
            <Label>货物 *</Label>
            <Select onValueChange={(v) => setValue("productId", v)}>
              <SelectTrigger>
                <SelectValue placeholder="选择货物" />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name} (库存: {p.currentStock} {p.unit}, 默认单价: {formatCurrency(p.unitPrice)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.productId && <p className="text-sm text-red-500">{errors.productId.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="quantity">数量 *</Label>
            <Input id="quantity" type="number" step="0.01" {...register("quantity")} />
            {errors.quantity && <p className="text-sm text-red-500">{errors.quantity.message}</p>}
            {selectedProduct && (
              <p className="text-xs text-muted-foreground">当前库存: {selectedProduct.currentStock} {selectedProduct.unit}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="unitPrice">单价 (元) *</Label>
            <Input id="unitPrice" type="number" step="0.01" {...register("unitPrice")} />
            {errors.unitPrice && <p className="text-sm text-red-500">{errors.unitPrice.message}</p>}
          </div>
          <div className="p-3 bg-slate-50 rounded-md">
            <p className="text-sm font-medium">
              合计金额: {formatCurrency(qty * price)}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">备注</Label>
            <Input id="note" {...register("note")} />
          </div>
          <Button type="submit" className="w-full">确认出库</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 3: Outbound page**

Create `src/app/outbound/page.tsx`:

```typescript
"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar-mobile";
import { OutboundDialog } from "@/components/outbound-dialog";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { Plus } from "lucide-react";

interface OutboundRecord {
  id: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  note: string | null;
  createdAt: string;
  product: { id: number; name: string; unit: string };
  operator: { username: string };
}

interface Product {
  id: number;
  name: string;
}

export default function OutboundPage() {
  const [records, setRecords] = useState<OutboundRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filterProduct, setFilterProduct] = useState("");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  const fetchRecords = useCallback(async () => {
    const params = new URLSearchParams();
    if (filterProduct) params.set("productId", filterProduct);
    if (filterStart) params.set("startDate", filterStart);
    if (filterEnd) params.set("endDate", filterEnd);
    const res = await fetch(`/api/outbound?${params}`);
    if (res.ok) setRecords(await res.json());
  }, [filterProduct, filterStart, filterEnd]);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.ok && r.json().then(setUser));
    fetch("/api/products").then((r) => r.json()).then(setProducts);
  }, []);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  async function handleSave(data: Record<string, unknown>) {
    const res = await fetch("/api/outbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error((await res.json()).error);
      return;
    }
    toast.success("出库成功");
    setDialogOpen(false);
    fetchRecords();
  }

  if (!user) return null;

  return (
    <div className="flex h-screen">
      <Sidebar role={user.role} username={user.username} />
      <div className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>出库记录</CardTitle>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />新增出库
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4 flex-wrap">
              <div className="space-y-1">
                <Label>货物筛选</Label>
                <Select value={filterProduct} onValueChange={setFilterProduct}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="全部" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部</SelectItem>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>开始日期</Label>
                <Input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)} className="w-40" />
              </div>
              <div className="space-y-1">
                <Label>结束日期</Label>
                <Input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)} className="w-40" />
              </div>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>时间</TableHead>
                  <TableHead>货物</TableHead>
                  <TableHead className="text-right">数量</TableHead>
                  <TableHead className="text-right">单价</TableHead>
                  <TableHead className="text-right">总价</TableHead>
                  <TableHead>操作人</TableHead>
                  <TableHead>备注</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{formatDate(r.createdAt)}</TableCell>
                    <TableCell className="font-medium">{r.product.name}</TableCell>
                    <TableCell className="text-right">{r.quantity} {r.product.unit}</TableCell>
                    <TableCell className="text-right">{formatCurrency(r.unitPrice)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(r.totalPrice)}</TableCell>
                    <TableCell>{r.operator.username}</TableCell>
                    <TableCell>{r.note || "-"}</TableCell>
                  </TableRow>
                ))}
                {records.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      暂无记录
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <OutboundDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onSave={handleSave}
        />

        <MobileSidebar />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/api/outbound src/components/outbound-dialog.tsx src/app/outbound && git commit -m "feat: add outbound API and page"
```

---

### Task 11: Stats API & Page

**Files:**
- Create: `src/app/api/stats/overview/route.ts`, `src/app/api/stats/report/route.ts`, `src/app/stats/page.tsx`

- [ ] **Step 1: Stats overview API**

Create `src/app/api/stats/overview/route.ts`:

```typescript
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
```

- [ ] **Step 2: Stats report API**

Create `src/app/api/stats/report/route.ts`:

```typescript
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
```

- [ ] **Step 3: Stats page**

Create `src/app/stats/page.tsx`:

```typescript
"use client";

import { useEffect, useState, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar-mobile";
import { formatCurrency } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface Summary {
  name: string;
  unit: string;
  totalQuantity: number;
  totalAmount: number;
}

interface Product {
  id: number;
  name: string;
}

export default function StatsPage() {
  const [summary, setSummary] = useState<Summary[]>([]);
  const [grandTotal, setGrandTotal] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [filterProduct, setFilterProduct] = useState("");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  const fetchReport = useCallback(async () => {
    const params = new URLSearchParams();
    if (filterProduct) params.set("productId", filterProduct);
    if (filterStart) params.set("startDate", filterStart);
    if (filterEnd) params.set("endDate", filterEnd);
    const res = await fetch(`/api/stats/report?${params}`);
    if (res.ok) {
      const data = await res.json();
      setSummary(data.summary);
      setGrandTotal(data.grandTotal);
    }
  }, [filterProduct, filterStart, filterEnd]);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.ok && r.json().then(setUser));
    fetch("/api/products").then((r) => r.json()).then(setProducts);
  }, []);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const chartData = summary.map((s) => ({
    name: s.name,
    数量: s.totalQuantity,
    金额: s.totalAmount,
  }));

  if (!user) return null;

  return (
    <div className="flex h-screen">
      <Sidebar role={user.role} username={user.username} />
      <div className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>统计分析</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4 flex-wrap">
                <div className="space-y-1">
                  <Label>货物筛选</Label>
                  <Select value={filterProduct} onValueChange={setFilterProduct}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="全部" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部</SelectItem>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>开始日期</Label>
                  <Input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)} className="w-40" />
                </div>
                <div className="space-y-1">
                  <Label>结束日期</Label>
                  <Input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)} className="w-40" />
                </div>
              </div>

              <div className="bg-slate-50 rounded-md p-4">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    <Bar dataKey="金额" fill="#2563eb" name="金额" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>货物统计</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>货物名称</TableHead>
                    <TableHead>单位</TableHead>
                    <TableHead className="text-right">出库数量</TableHead>
                    <TableHead className="text-right">出库金额</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summary.map((s, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{s.unit}</TableCell>
                      <TableCell className="text-right">{s.totalQuantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(s.totalAmount)}</TableCell>
                    </TableRow>
                  ))}
                  {summary.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        暂无数据
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              <div className="mt-4 text-right">
                <span className="text-lg font-bold">
                  总金额汇总: {formatCurrency(grandTotal)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
        <MobileSidebar />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/api/stats src/app/stats && git commit -m "feat: add stats API and page with chart"
```

---

### Task 12: Users API & Page

**Files:**
- Create: `src/app/api/users/route.ts`, `src/app/api/users/[id]/route.ts`, `src/app/users/page.tsx`, `src/components/user-dialog.tsx`

- [ ] **Step 1: Users API**

Create `src/app/api/users/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const users = await db.user.findMany({
    select: { id: true, username: true, role: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { username, password, role } = await req.json();

  if (!username || !password) {
    return NextResponse.json({ error: "用户名和密码不能为空" }, { status: 400 });
  }

  const existing = await db.user.findUnique({ where: { username } });
  if (existing) {
    return NextResponse.json({ error: "用户名已存在" }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await db.user.create({
    data: { username, passwordHash, role: role || "staff" },
    select: { id: true, username: true, role: true, createdAt: true },
  });

  return NextResponse.json(user, { status: 201 });
}
```

- [ ] **Step 2: Users delete API**

Create `src/app/api/users/[id]/route.ts`:

```typescript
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
```

- [ ] **Step 3: User dialog**

Create `src/components/user-dialog.tsx`:

```typescript
"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const schema = z.object({
  username: z.string().min(1, "用户名不能为空"),
  password: z.string().min(6, "密码至少6位"),
  role: z.enum(["admin", "staff"]),
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: FormData) => void;
}

export function UserDialog({ open, onOpenChange, onSave }: Props) {
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", password: "", role: "staff" },
  });

  useEffect(() => {
    if (open) reset({ username: "", password: "", role: "staff" });
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新增用户</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSave)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">用户名 *</Label>
            <Input id="username" {...register("username")} />
            {errors.username && <p className="text-sm text-red-500">{errors.username.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">密码 *</Label>
            <Input id="password" type="password" {...register("password")} />
            {errors.password && <p className="text-sm text-red-500">{errors.password.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>角色</Label>
            <Select defaultValue="staff" onValueChange={(v) => setValue("role", v as "admin" | "staff")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">管理员</SelectItem>
                <SelectItem value="staff">普通员工</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" className="w-full">创建用户</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 4: Users page**

Create `src/app/users/page.tsx`:

```typescript
"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar-mobile";
import { UserDialog } from "@/components/user-dialog";
import { DeleteConfirm } from "@/components/delete-confirm";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface User {
  id: number;
  username: string;
  role: string;
  createdAt: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [me, setMe] = useState<{ username: string; role: string } | null>(null);

  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    if (res.ok) setUsers(await res.json());
  }, []);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.ok && r.json().then(setMe));
    fetchUsers();
  }, [fetchUsers]);

  async function handleSave(data: Record<string, unknown>) {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error((await res.json()).error);
      return;
    }
    toast.success("用户已创建");
    setDialogOpen(false);
    fetchUsers();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/users/${deleteTarget.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error((await res.json()).error);
      return;
    }
    toast.success("用户已删除");
    setDeleteTarget(null);
    fetchUsers();
  }

  if (!me || me.role !== "admin") {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-muted-foreground">仅管理员可访问此页面</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      <Sidebar role={me.role} username={me.username} />
      <div className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>用户管理</CardTitle>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />新增用户
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>用户名</TableHead>
                  <TableHead>角色</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="w-24">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.username}</TableCell>
                    <TableCell>
                      <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                        {u.role === "admin" ? "管理员" : "普通员工"}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(u.createdAt)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(u)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <UserDialog open={dialogOpen} onOpenChange={setDialogOpen} onSave={handleSave} />

        <DeleteConfirm
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          description={`确定要删除用户「${deleteTarget?.username}」吗？`}
        />

        <MobileSidebar />
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/api/users src/components/user-dialog.tsx src/app/users && git commit -m "feat: add users API and page (admin only)"
```

---

### Task 13: Settings Page

**Files:**
- Create: `src/app/settings/page.tsx`, `src/components/change-password-dialog.tsx`, `src/app/api/settings/route.ts`

- [ ] **Step 1: Settings API**

Create `src/app/api/settings/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { action, oldPassword, newPassword } = await req.json();

  if (action === "changePassword") {
    if (!oldPassword || !newPassword) {
      return NextResponse.json({ error: "请输入旧密码和新密码" }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: "新密码至少6位" }, { status: 400 });
    }

    const user = await db.user.findUnique({ where: { id: session.id } });
    if (!user) {
      return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    }

    const valid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "旧密码错误" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.user.update({ where: { id: session.id }, data: { passwordHash } });

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "未知操作" }, { status: 400 });
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const products = await db.product.findMany({ orderBy: { name: "asc" } });
  const inbound = await db.inboundRecord.findMany({
    include: { product: true, operator: { select: { username: true } } },
    orderBy: { createdAt: "desc" },
  });
  const outbound = await db.outboundRecord.findMany({
    include: { product: true, operator: { select: { username: true } } },
    orderBy: { createdAt: "desc" },
  });

  // Build CSV
  const lines: string[] = [];

  lines.push("货物列表");
  lines.push("名称,编号,单位,默认单价,当前库存,预警阈值");
  for (const p of products) {
    lines.push(`${p.name},${p.code || ""},${p.unit},${p.unitPrice},${p.currentStock},${p.alertThreshold}`);
  }

  lines.push("");
  lines.push("入库记录");
  lines.push("时间,货物,数量,操作人,备注");
  for (const r of inbound) {
    lines.push(`${r.createdAt.toISOString()},${r.product.name},${r.quantity}${r.product.unit},${r.operator.username},${r.note || ""}`);
  }

  lines.push("");
  lines.push("出库记录");
  lines.push("时间,货物,数量,单价,总价,操作人,备注");
  for (const r of outbound) {
    lines.push(`${r.createdAt.toISOString()},${r.product.name},${r.quantity}${r.product.unit},${r.unitPrice},${r.totalPrice},${r.operator.username},${r.note || ""}`);
  }

  const csv = "\uFEFF" + lines.join("\n"); // BOM for Excel

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="warehouse-export-${new Date().toISOString().split("T")[0]}.csv"`,
    },
  });
}
```

- [ ] **Step 2: Change password dialog**

Create `src/components/change-password-dialog.tsx`:

```typescript
"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const schema = z.object({
  oldPassword: z.string().min(1, "请输入旧密码"),
  newPassword: z.string().min(6, "新密码至少6位"),
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChangePasswordDialog({ open, onOpenChange }: Props) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { oldPassword: "", newPassword: "" },
  });

  useEffect(() => {
    if (open) reset({ oldPassword: "", newPassword: "" });
  }, [open, reset]);

  async function onSubmit(data: FormData) {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "changePassword", ...data }),
    });
    if (!res.ok) {
      toast.error((await res.json()).error);
      return;
    }
    toast.success("密码已修改");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>修改密码</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="oldPassword">旧密码</Label>
            <Input id="oldPassword" type="password" {...register("oldPassword")} />
            {errors.oldPassword && <p className="text-sm text-red-500">{errors.oldPassword.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="newPassword">新密码</Label>
            <Input id="newPassword" type="password" {...register("newPassword")} />
            {errors.newPassword && <p className="text-sm text-red-500">{errors.newPassword.message}</p>}
          </div>
          <Button type="submit" className="w-full">确认修改</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 3: Settings page**

Create `src/app/settings/page.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar-mobile";
import { ChangePasswordDialog } from "@/components/change-password-dialog";
import { toast } from "sonner";
import { Key, Download } from "lucide-react";

export default function SettingsPage() {
  const [pwdOpen, setPwdOpen] = useState(false);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.ok && r.json().then(setUser));
  }, []);

  async function exportData() {
    const res = await fetch("/api/settings");
    if (!res.ok) {
      toast.error("导出失败");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `warehouse-export-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("数据已导出");
  }

  if (!user) return null;

  return (
    <div className="flex h-screen">
      <Sidebar role={user.role} username={user.username} />
      <div className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6">
        <Card>
          <CardHeader>
            <CardTitle>系统设置</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" className="w-full justify-start" onClick={() => setPwdOpen(true)}>
              <Key className="h-4 w-4 mr-2" />
              修改密码
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={exportData}>
              <Download className="h-4 w-4 mr-2" />
              导出数据 (CSV)
            </Button>
          </CardContent>
        </Card>

        <ChangePasswordDialog open={pwdOpen} onOpenChange={setPwdOpen} />
        <MobileSidebar />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/settings src/components/change-password-dialog.tsx src/app/api/settings && git commit -m "feat: add settings page with password change and CSV export"
```

---

### Task 14: Dashboard Page

**Files:**
- Create: `src/app/page.tsx`

- [ ] **Step 1: Dashboard page**

Create `src/app/page.tsx`:

```typescript
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar-mobile";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import { ArrowDownToLine, ArrowUpFromLine, AlertTriangle, Package, DollarSign } from "lucide-react";

interface Overview {
  totalProducts: number;
  alertCount: number;
  todayInboundCount: number;
  todayOutboundAmount: number;
  alertProducts: { id: number; name: string; unit: string; currentStock: number; alertThreshold: number }[];
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);
  const [showAlerts, setShowAlerts] = useState(false);
  const router = useRouter();

  const fetchOverview = useCallback(async () => {
    const res = await fetch("/api/stats/overview");
    if (res.ok) setOverview(await res.json());
  }, []);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.ok && r.json().then(setUser));
    fetchOverview();
  }, [fetchOverview]);

  if (!user || !overview) return null;

  return (
    <div className="flex h-screen">
      <Sidebar role={user.role} username={user.username} />
      <div className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6">
        <h1 className="text-2xl font-bold mb-6">仪表盘</h1>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">货物总数</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{overview.totalProducts}</p>
            </CardContent>
          </Card>

          <Card className={overview.alertCount > 0 ? "border-red-300 bg-red-50" : ""}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">库存预警</CardTitle>
              <AlertTriangle className={`h-4 w-4 ${overview.alertCount > 0 ? "text-red-500" : "text-muted-foreground"}`} />
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-bold ${overview.alertCount > 0 ? "text-red-600" : ""}`}>
                {overview.alertCount}
              </p>
              {overview.alertCount > 0 && (
                <Button variant="link" size="sm" className="p-0 h-auto text-xs text-red-500" onClick={() => setShowAlerts(true)}>
                  查看详情
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">今日入库</CardTitle>
              <ArrowDownToLine className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{overview.todayInboundCount}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">今日销售额</CardTitle>
              <DollarSign className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">¥{overview.todayOutboundAmount.toFixed(2)}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => router.push("/inbound")}>
            <ArrowDownToLine className="h-8 w-8 text-green-500" />
            <span className="text-lg">快速入库</span>
          </Button>
          <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => router.push("/outbound")}>
            <ArrowUpFromLine className="h-8 w-8 text-blue-500" />
            <span className="text-lg">快速出库</span>
          </Button>
        </div>

        <AlertDialog open={showAlerts} onOpenChange={setShowAlerts}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>库存预警</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-2 mt-2">
                  {overview.alertProducts.map((p) => (
                    <div key={p.id} className="flex justify-between items-center p-2 bg-red-50 rounded">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-sm">
                        当前: <span className="text-red-600 font-bold">{p.currentStock}</span> {p.unit}
                        / 阈值: {p.alertThreshold} {p.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
          </AlertDialogContent>
        </AlertDialog>

        <MobileSidebar />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/page.tsx && git commit -m "feat: add dashboard page with overview cards and alerts"
```

---

### Task 15: PWA Setup

**Files:**
- Create: `public/manifest.json`, `next.config.ts`
- Read and modify: `next.config.ts`

- [ ] **Step 1: Create manifest.json**

Create `public/manifest.json`:

```json
{
  "name": "仓库管理系统",
  "short_name": "仓库管理",
  "description": "仓库出入库管理系统",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#0f172a",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

- [ ] **Step 2: Generate placeholder icons**

Run:
```bash
cd "E:/仓库管理" && mkdir -p public/icons
```

Then create two placeholder PNG icons. The simplest way:
- `public/icons/icon-192.png` — 192x192 solid color PNG (use any image tool or placeholder)
- `public/icons/icon-512.png` — 512x512 solid color PNG

These can be any valid PNG image. For development only, you can skip this step — PWA install won't work without real icons but the app functions normally. Before production, replace with real app icons.

- [ ] **Step 3: Configure next-pwa**

Read `next.config.ts`, then replace content:

```typescript
import type { NextConfig } from "next";
import withPWA from "next-pwa";

const nextConfig: NextConfig = {
  // Next.js config
};

const pwaConfig = withPWA({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
});

export default pwaConfig(nextConfig);
```

- [ ] **Step 4: Commit**

```bash
git add public/manifest.json next.config.ts && git commit -m "feat: add PWA manifest and next-pwa config"
```

---

### Task 16: Final Integration & Validation

**Files:**
- None new

- [ ] **Step 1: Build check**

Run:
```bash
cd "E:/仓库管理" && npx prisma generate && npm run build 2>&1 | tail -30
```

Expected: Build succeeds with no TypeScript errors. Fix any errors that appear.

- [ ] **Step 2: Dev server smoke test**

Run:
```bash
cd "E:/仓库管理" && npm run dev
```

Then verify:
```
- Open http://localhost:3000 → redirects to /login
- Login with admin/admin123 → redirects to dashboard
- Navigate to /products, /inbound, /outbound, /stats, /users, /settings
- Create a product, create an inbound record, create an outbound record
- Check that stock updates correctly
- Check that statistics show data
- Check that stock alert shows on dashboard when stock <= threshold
```

- [ ] **Step 3: Mobile PWA test**

Open Chrome DevTools → Lighthouse → PWA audit. Verify the PWA checklist passes (manifest, service worker, installable).

- [ ] **Step 4: Final commit**

```bash
git add -A && git commit -m "chore: final fixes and validation passes"
```

---

## Summary

| Task | Component | Key Files |
|------|-----------|-----------|
| 1 | Scaffolding | package.json, config files |
| 2 | Database | prisma/schema.prisma, seed.ts, db.ts |
| 3 | Auth Lib | lib/auth.ts, lib/utils.ts |
| 4 | Auth API | api/auth/* |
| 5 | Middleware | middleware.ts |
| 6 | Login + Layout | login/page.tsx, sidebar, layout.tsx |
| 7 | Products API | api/products/* |
| 8 | Products Page | products/page.tsx, product-dialog |
| 9 | Inbound | api/inbound, inbound/page.tsx, inbound-dialog |
| 10 | Outbound | api/outbound, outbound/page.tsx, outbound-dialog |
| 11 | Stats | api/stats/*, stats/page.tsx + Recharts |
| 12 | Users | api/users/*, users/page.tsx, user-dialog |
| 13 | Settings | settings/page.tsx, change-password, CSV export |
| 14 | Dashboard | page.tsx with overview cards + alerts |
| 15 | PWA | manifest.json, next-pwa config |
| 16 | Validation | Build, smoke test, PWA audit |

**Total: 16 tasks, estimated ~2.5 hours for an experienced developer.**
