"use client";

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function FileUploader({
  workspaceId,
  boardId,
  itemId,
  onUploaded,
}: {
  workspaceId: string;
  boardId: string;
  itemId: string;
  onUploaded?: () => void;
}) {
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setBusy(true);
    try {
      const res = await fetch("/api/files/presign", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          boardId,
          itemId,
          filename: file.name,
          contentType: file.type || "application/octet-stream",
          size: file.size,
        }),
      });
      if (!res.ok) throw new Error("Failed to presign upload");
      const data = (await res.json()) as { uploadUrl: string; publicUrl?: string | null };

      const put = await fetch(data.uploadUrl, {
        method: "PUT",
        headers: { "content-type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!put.ok) throw new Error("Failed to upload");

      toast.success("Uploaded");
      onUploaded?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Input type="file" onChange={onChange} disabled={busy} />
      <div className="text-xs text-muted-foreground">{busy ? "Uploading..." : ""}</div>
    </div>
  );
}

