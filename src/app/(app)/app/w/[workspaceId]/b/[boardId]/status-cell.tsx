"use client";

import * as React from "react";

function getStatusClass(status: string) {
  const key = status.trim().toLowerCase();

  if (key === "todo") {
    return "border-gray-200 bg-gray-50 text-gray-700";
  }

  if (key === "doing" || key === "in progress") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (key === "done") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (key === "blocked") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-gray-200 bg-white text-gray-700";
}

export function StatusCell({
  name = "status",
  defaultValue,
  options,
  action,
}: {
  name?: string;
  defaultValue: string;
  options: string[];
  action: (formData: FormData) => void | Promise<void>;
}) {
  const [value, setValue] = React.useState(defaultValue);

  React.useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue]);

  return (
    <form action={action}>
      <select
        name={name}
        value={value}
        onChange={(e) => {
          const form = e.currentTarget.form;
          const nextValue = e.currentTarget.value;

          setValue(nextValue);
          form?.requestSubmit();
        }}
        className={`h-10 w-full rounded-xl border px-3 text-sm font-medium outline-none transition focus:ring-1 focus:ring-black/10 ${getStatusClass(
          value,
        )}`}
      >
        <option value="">—</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </form>
  );
}