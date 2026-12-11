"use client";

import { Header } from "@/components/layout/header";
import { VendorsWorkspace } from "@/features/finance-vendors/components/VendorsWorkspace";

export default function FinanceVendorsPage() {
  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Vendor management"
        subtitle="HQ and branch suppliers — linked to expense records"
      />
      <div className="p-6">
        <VendorsWorkspace mode="hq" />
      </div>
    </div>
  );
}