"use client";

import { Header } from "@/components/layout/header";
import { VendorsWorkspace } from "@/features/finance-vendors/components/VendorsWorkspace";

export default function BranchVendorsPage() {
  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Vendors"
        subtitle="Branch suppliers plus company-wide HQ vendors available on expenses"
      />
      <div className="p-6">
        <VendorsWorkspace mode="branch" />
      </div>
    </div>
  );
}