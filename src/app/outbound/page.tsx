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
import { DeleteConfirm } from "@/components/delete-confirm";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { Plus, Trash2, Search } from "lucide-react";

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
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<OutboundRecord | null>(null);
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
    fetch("/api/auth/me").then((r) => { if (r.ok) r.json().then(setUser); });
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
      try { toast.error((await res.json()).error); } catch { toast.error("操作失败"); }
      return;
    }
    toast.success("出库成功");
    setDialogOpen(false);
    fetchRecords();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/outbound/${deleteTarget.id}`, { method: "DELETE" });
    if (!res.ok) {
      try { toast.error((await res.json()).error); } catch { toast.error("删除失败"); }
      return;
    }
    toast.success("出库记录已删除");
    setDeleteTarget(null);
    fetchRecords();
  }

  const filteredRecords = search
    ? records.filter((r) => r.product.name.toLowerCase().includes(search.toLowerCase()))
    : records;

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
          <CardContent>
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索货物名称..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-3 mb-4">
              <div className="w-40">
                <Select value={filterProduct} onValueChange={(v) => setFilterProduct(v ?? "all")}>
                  <SelectTrigger>
                    <SelectValue placeholder="全部货物" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部货物</SelectItem>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-1">
                <Label className="text-xs">从</Label>
                <Input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)} className="w-36" />
              </div>
              <div className="flex items-center gap-1">
                <Label className="text-xs">到</Label>
                <Input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)} className="w-36" />
              </div>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>货物</TableHead>
                  <TableHead className="text-right">数量</TableHead>
                  <TableHead className="text-right">单价</TableHead>
                  <TableHead className="text-right">总价</TableHead>
                  <TableHead>操作人</TableHead>
                  <TableHead>备注</TableHead>
                  <TableHead>时间</TableHead>
                  {user.role === "admin" && <TableHead className="w-16" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.product.name}</TableCell>
                    <TableCell className="text-right">{r.quantity} {r.product.unit}</TableCell>
                    <TableCell className="text-right">{formatCurrency(r.unitPrice)}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(r.totalPrice)}</TableCell>
                    <TableCell>{r.operator.username}</TableCell>
                    <TableCell>{r.note || "-"}</TableCell>
                    <TableCell>{formatDate(r.createdAt)}</TableCell>
                    {user.role === "admin" && (
                      <TableCell>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(r)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <OutboundDialog open={dialogOpen} onOpenChange={setDialogOpen} onSave={handleSave} />
        <DeleteConfirm
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          description={`确定要删除该出库记录吗？库存将相应恢复。`}
        />
        <MobileSidebar />
      </div>
    </div>
  );
}
