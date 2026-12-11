"use client";

import { Header } from "@/components/layout/header";
import { ExpensesWorkspace } from "@/features/finance-expenses/components/ExpensesWorkspace";

export default function CompanyExpensesPage() {
  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Company & branch expenses"
        subtitle="Record HQ costs and review branch submissions (filter by branch in list)"
      />
      <div className="p-6">
        <ExpensesWorkspace mode="hq" />
      </div>
    </div>
  );
}