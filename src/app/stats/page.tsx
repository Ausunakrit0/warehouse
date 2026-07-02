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
import { Search } from "lucide-react";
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
  const [search, setSearch] = useState("");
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
    fetch("/api/auth/me").then((r) => { if (r.ok) r.json().then(setUser); });
    fetch("/api/products").then((r) => r.json()).then(setProducts);
  }, []);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const filteredSummary = search
    ? summary.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()))
    : summary;

  const chartData = filteredSummary.map((s) => ({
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
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索货物名称..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex gap-4 flex-wrap">
                <div className="space-y-1">
                  <Label>货物筛选</Label>
                  <Select value={filterProduct} onValueChange={(v) => setFilterProduct(v ?? "all")}>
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
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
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
                  {filteredSummary.map((s, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{s.unit}</TableCell>
                      <TableCell className="text-right">{s.totalQuantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(s.totalAmount)}</TableCell>
                    </TableRow>
                  ))}
                  {filteredSummary.length === 0 && (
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
