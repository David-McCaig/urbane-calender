import type React from "react";
import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";

export default function DropZone({
  id,
  className,
  children,
  disabled = false,
}: {
  id: string;
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id,
    disabled,
  });

  const isUnscheduledDropZone = id === "unscheduled-jobs";

  return (
    <div
      ref={setNodeRef}
      className={cn(
        className,
        isOver
          ? isUnscheduledDropZone
            ? "bg-green-50 border-green-400 border-solid"
            : "border-[#1b214f]/25 bg-[#1b214f]/5"
          : null,
        disabled && "cursor-not-allowed",
      )}
    >
      {children}
    </div>
  );
}
