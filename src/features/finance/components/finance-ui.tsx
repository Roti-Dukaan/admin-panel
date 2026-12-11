"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

/** Uppercase field label used across finance / inventory tables */
export function FinanceFieldLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Label
      className={cn(
        "text-[11px] font-bold uppercase tracking-wider text-gray-400",
        className,
      )}
    >
      {children}
    </Label>
  );
}

export function FinanceFilterCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function FinanceStatCard({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: "positive" | "negative" | "neutral";
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{label}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-bold tabular-nums",
          highlight === "positive" && "text-emerald-700",
          highlight === "negative" && "text-red-600",
          (!highlight || highlight === "neutral") && "text-gray-900",
        )}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
    </div>
  );
}

export function FinanceSectionCard({
  title,
  description,
  children,
  actions,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("border-gray-200 shadow-sm", className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-4">
        <div>
          <CardTitle className="text-base text-gray-900">{title}</CardTitle>
          {description && (
            <CardDescription className="mt-1 text-gray-500">{description}</CardDescription>
          )}
        </div>
        {actions}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function FinanceTable({
  children,
  empty,
  loading,
  colSpan = 5,
}: {
  children: React.ReactNode;
  empty?: React.ReactNode;
  loading?: boolean;
  colSpan?: number;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : (
        <table className="min-w-full text-sm">{children}</table>
      )}
      {!loading && empty && (
        <div className="px-4 py-10 text-center text-sm text-gray-500">{empty}</div>
      )}
    </div>
  );
}

export function FinanceTableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="bg-gray-50 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">
      {children}
    </thead>
  );
}

export function FinanceTableTh({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <th className={cn("px-4 py-3", className)}>{children}</th>;
}

export function FinanceTableBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-gray-100">{children}</tbody>;
}

export function FinanceEmptyRow({
  colSpan,
  message,
}: {
  colSpan: number;
  message: string;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-gray-500">
        {message}
      </td>
    </tr>
  );
}

export function FinanceInfoBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-orange-100 bg-orange-50/60 px-4 py-3 text-sm text-gray-700">
      {children}
    </div>
  );
}

export function FinanceCenteredLoader() {
  return (
    <div className="flex justify-center py-16">
      <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
    </div>
  );
}

/** Modal shell aligned with branches / team dialogs across admin */
export function FinanceFormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  contentClassName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentClassName?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "sm:max-w-lg max-h-[90vh] overflow-y-auto",
          contentClassName,
        )}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <div className="space-y-4 py-1">{children}</div>
        {footer ? <DialogFooter className="gap-2 sm:gap-0">{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}