"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

// Lightweight native <select> wrapper styled to match the theme. Avoids the
// extra Radix bundle where a simple dropdown suffices (search/leaderboard filters).
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: { value: string; label: string }[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "h-10 w-full cursor-pointer rounded-md border border-input bg-surface-2 px-3 text-sm text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} className="bg-surface text-foreground">
          {o.label}
        </option>
      ))}
    </select>
  ),
);
Select.displayName = "Select";
