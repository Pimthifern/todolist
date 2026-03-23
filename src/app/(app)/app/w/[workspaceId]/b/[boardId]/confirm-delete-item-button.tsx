"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function ConfirmDeleteItemButton({
  title,
  formId,
}: {
  title: string;
  formId: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-10 rounded-xl border-red-200 px-3.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700"
        >
          Delete
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>ยืนยันการลบรายการ</AlertDialogTitle>
          <AlertDialogDescription>
            คุณกำลังจะลบรายการ{" "}
            <span className="font-medium text-gray-900">"{title}"</span>{" "}
            ออกจากบอร์ด และไม่สามารถย้อนกลับได้
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-xl">
            ยกเลิก
          </AlertDialogCancel>

          <AlertDialogAction asChild>
            <Button
              type="submit"
              form={formId}
              className="rounded-xl bg-red-600 text-white hover:bg-red-700"
            >
              ลบรายการ
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}