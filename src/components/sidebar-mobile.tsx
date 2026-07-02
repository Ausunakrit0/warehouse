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
