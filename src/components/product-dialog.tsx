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
    resolver: zodResolver(schema) as any,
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
        <form onSubmit={handleSubmit(onSave as any)} className="space-y-4">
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
