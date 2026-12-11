"use client";

import { Header } from "@/components/layout/header";
import { ExpensesWorkspace } from "@/features/finance-expenses/components/ExpensesWorkspace";

export default function BranchFinancePage() {
  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Branch finance"
        subtitle="Enter operating expenses for your branch — HQ approves FOFO/COCO/FOCO locations"
      />
      <div className="p-6">
        <ExpensesWorkspace mode="branch" />
      </div>
    </div>
  );
}