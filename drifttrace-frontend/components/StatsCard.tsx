"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: ReactNode;
  subtitle?: string;
  icon?: ReactNode;
  loading?: boolean;
  onClick?: () => void;
  className?: string;
}

export function StatsCard({
  title,
  value,
  subtitle,
  icon,
  loading = false,
  onClick,
  className,
}: StatsCardProps) {
  return (
    <div
      className={cn(
        "p-6 bg-card rounded-lg border border-border hover:shadow-md transition",
        onClick && "cursor-pointer hover:border-primary/50",
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
        {icon && <div className="text-muted-foreground">{icon}</div>}
      </div>
      <div className="flex items-baseline gap-2">
        {loading ? (
          <div className="h-8 w-24 bg-muted animate-pulse rounded" />
        ) : (
          <>
            <div className="text-3xl font-bold">{value}</div>
            {subtitle && (
              <span className="text-sm text-muted-foreground">{subtitle}</span>
            )}
          </>
        )}
      </div>
    </div>
  );
}




