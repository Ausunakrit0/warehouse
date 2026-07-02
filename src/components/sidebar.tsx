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
