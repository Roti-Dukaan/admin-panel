"use client";

import { Header } from "@/components/layout/header";
import { RecipesWorkspace } from "@/features/recipes/components/RecipesWorkspace";

export default function RecipesPage() {
  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Standard recipes"
        subtitle="HQ kitchen specs — one recipe per menu item, shared with every branch"
      />
      <div className="p-6">
        <RecipesWorkspace mode="hq" />
      </div>
    </div>
  );
}