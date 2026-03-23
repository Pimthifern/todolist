"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type BoardTabsProps = {
  workspaceId: string;
  boardId: string;
};

export function BoardTabs({ workspaceId, boardId }: BoardTabsProps) {
  const pathname = usePathname();

  const tabs = [
    { label: "Table", href: `/app/w/${workspaceId}/b/${boardId}` },
    { label: "Kanban", href: `/app/w/${workspaceId}/b/${boardId}/kanban` },
    { label: "Timeline", href: `/app/w/${workspaceId}/b/${boardId}/timeline` },
    { label: "Calendar", href: `/app/w/${workspaceId}/b/${boardId}/calendar` },
  ];

  return (
    <nav className="flex flex-wrap items-center gap-1.5">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={[
              "inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-medium",
              "transition-all duration-200 ease-out",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/10",
              isActive
                ? "bg-gray-900 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 hover:scale-[1.02] active:scale-[0.98]",
            ].join(" ")}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}