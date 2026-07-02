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
  const [me, setMe] = useState<{ id: number; username: string; role: string } | null>(null);

  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    if (res.ok) setUsers(await res.json());
  }, []);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => { if (r.ok) r.json().then(setMe); });
    fetchUsers();
  }, [fetchUsers]);

  async function handleSave(data: Record<string, unknown>) {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      try { toast.error((await res.json()).error); } catch { toast.error("操作失败"); }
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
      try { toast.error((await res.json()).error); } catch { toast.error("操作失败"); }
      return;
    }
    toast.success("用户已删除");
    setDeleteTarget(null);
    fetchUsers();
  }

  if (!me) return null;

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
                        {u.role === "admin" ? "管理员" : "员工"}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(u.createdAt)}</TableCell>
                    <TableCell>
                      {u.id !== me.id && (
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(u)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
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
          description={`确定要删除用户「${deleteTarget?.username}」吗？此操作不可撤销。`}
        />
        <MobileSidebar />
      </div>
    </div>
  );
}
