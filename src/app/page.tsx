"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar-mobile";
import { Badge } from "@/components/ui/badge";
import { Package, AlertTriangle, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";

interface Overview {
  totalProducts: number;
  alertCount: number;
  todayInboundCount: number;
  todayOutboundAmount: number;
  alertProducts: {
    id: number;
    name: string;
    unit: string;
    currentStock: number;
    alertThreshold: number;
  }[];
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => { if (r.ok) r.json().then(setUser); });
    fetch("/api/stats/overview").then((r) => r.json()).then(setOverview);
  }, []);

  if (!user || !overview) return null;

  return (
    <div className="flex h-screen">
      <Sidebar role={user.role} username={user.username} />
      <div className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6">
        <div className="space-y-6">
          <h1 className="text-2xl font-bold">仪表盘</h1>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">货物总数</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{overview.totalProducts}</p>
              </CardContent>
            </Card>

            <Card className={overview.alertCount > 0 ? "border-red-300" : ""}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">库存预警</CardTitle>
                <AlertTriangle className={`h-4 w-4 ${overview.alertCount > 0 ? "text-red-500" : "text-muted-foreground"}`} />
              </CardHeader>
              <CardContent>
                <p className={`text-2xl font-bold ${overview.alertCount > 0 ? "text-red-600" : ""}`}>
                  {overview.alertCount}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">今日入库</CardTitle>
                <ArrowDownToLine className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{overview.todayInboundCount}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">今日出库金额</CardTitle>
                <ArrowUpFromLine className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">¥{overview.todayOutboundAmount.toFixed(2)}</p>
              </CardContent>
            </Card>
          </div>

          {overview.alertProducts.length > 0 && (
            <Card className="border-red-200">
              <CardHeader>
                <CardTitle className="text-red-600 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  库存预警货物
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {overview.alertProducts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-3 bg-red-50 rounded-md">
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-sm text-muted-foreground">
                          当前: {p.currentStock} {p.unit} / 阈值: {p.alertThreshold} {p.unit}
                        </p>
                      </div>
                      <Badge variant="destructive">库存不足</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        <MobileSidebar />
      </div>
    </div>
  );
}
