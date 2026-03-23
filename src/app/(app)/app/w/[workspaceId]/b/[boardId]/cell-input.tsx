"use client";

import { Input } from "@/components/ui/input";

export function AutoSubmitInput({
  type,
  name,
  defaultValue,
}: {
  type?: string;
  name: string;
  defaultValue?: string | number | null;
}) {
  const safeDefaultValue =
    typeof defaultValue === "string" || typeof defaultValue === "number"
      ? String(defaultValue)
      : "";

  return (
    <Input
      type={type}
      name={name}
      defaultValue={safeDefaultValue}
      onChange={(e) => {
        e.currentTarget.form?.requestSubmit();
      }}
      onBlur={(e) => {
        e.currentTarget.form?.requestSubmit();
      }}
      className="h-10 rounded-xl border-gray-200 bg-white px-3 text-sm shadow-none focus-visible:ring-1 focus-visible:ring-black/10"
    />
  );
}