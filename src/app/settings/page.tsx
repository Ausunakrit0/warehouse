"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar-mobile";
import { ChangePasswordDialog } from "@/components/change-password-dialog";
import { toast } from "sonner";
import { Key, Download } from "lucide-react";

export default function SettingsPage() {
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  const fetchUser = useCallback(async () => {
    const res = await fetch("/api/auth/me");
    if (res.ok) setUser(await res.json());
  }, []);

  useEffect(() => { fetchUser(); }, [fetchUser]);

  async function handleChangePassword(data: Record<string, unknown>) {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      try { toast.error((await res.json()).error); } catch { toast.error("操作失败"); }
      return;
    }
    toast.success("密码已修改");
    setPasswordDialogOpen(false);
  }

  async function handleExport() {
    const res = await fetch("/api/settings");
    if (!res.ok) {
      toast.error("导出失败");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "outbound-records.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("导出成功");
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
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-medium">修改密码</p>
                <p className="text-sm text-muted-foreground">修改您的登录密码</p>
              </div>
              <Button variant="outline" onClick={() => setPasswordDialogOpen(true)}>
                <Key className="h-4 w-4 mr-2" />修改密码
              </Button>
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-medium">数据导出</p>
                <p className="text-sm text-muted-foreground">导出所有出库记录为 CSV 文件</p>
              </div>
              <Button variant="outline" onClick={handleExport}>
                <Download className="h-4 w-4 mr-2" />导出 CSV
              </Button>
            </div>
          </CardContent>
        </Card>

        <ChangePasswordDialog
          open={passwordDialogOpen}
          onOpenChange={setPasswordDialogOpen}
          onSave={handleChangePassword}
        />
        <MobileSidebar />
      </div>
    </div>
  );
}
