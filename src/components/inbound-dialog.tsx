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
    resolver: zodResolver(schema) as any,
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
        <form onSubmit={handleSubmit(onSave as any)} className="space-y-4">
          <div className="space-y-2">
            <Label>货物 *</Label>
            <Select onValueChange={(v) => setValue("productId", v as string)}>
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
