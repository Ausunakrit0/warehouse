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
import { Pencil, Trash2, Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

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
  const [search, setSearch] = useState("");
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  const fetchProducts = useCallback(async () => {
    const res = await fetch("/api/products");
    if (res.ok) setProducts(await res.json());
  }, []);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => { if (r.ok) r.json().then(setUser); });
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
      try { toast.error((await res.json()).error); } catch { toast.error("操作失败"); }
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
      try {
        const data = await res.json();
        toast.error(data.error || "删除失败");
      } catch {
        toast.error("删除失败，该货物可能有关联的出入库记录");
      }
      return;
    }
    toast.success("货物已删除");
    setDeleteTarget(null);
    fetchProducts();
  }

  const filtered = search
    ? products.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.code && p.code.toLowerCase().includes(search.toLowerCase()))
      )
    : products;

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
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索货物名称或编号..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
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
                {filtered.map((p) => (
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
