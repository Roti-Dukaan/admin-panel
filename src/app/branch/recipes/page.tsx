"use client";

import { Header } from "@/components/layout/header";
import { RecipesWorkspace } from "@/features/recipes/components/RecipesWorkspace";

export default function BranchRecipesPage() {
  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Recipes"
        subtitle="Standard preparation from HQ — same ingredients at every branch"
      />
      <div className="p-6">
        <RecipesWorkspace mode="branch" />
      </div>
    </div>
  );
}