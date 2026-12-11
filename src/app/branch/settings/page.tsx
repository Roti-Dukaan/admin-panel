"use client";

import { Header } from "@/components/layout/header";
import { BranchSettingsFulfillment } from "@/features/branch-fulfillment/components/BranchSettingsFulfillment";

export default function BranchSettingsPage() {
  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Settings"
        subtitle="Control how customers can order from your branch."
      />
      <div className="px-6 py-4 max-w-2xl">
        <BranchSettingsFulfillment />
      </div>
    </div>
  );
}