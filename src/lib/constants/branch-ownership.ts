export type BranchOwnershipModel = "COCO" | "FOFO" | "FOCO";

export const BRANCH_OWNERSHIP: Record<
  BranchOwnershipModel,
  { label: string; fullName: string; description: string }
> = {
  COCO: {
    label: "COCO",
    fullName: "Company Owned, Company Operated",
    description: "Fully owned and run by Roti Dukaan HQ.",
  },
  FOFO: {
    label: "FOFO",
    fullName: "Franchise Owned, Franchise Operated",
    description: "Franchisee owns and operates; expense approval requires Owner / Super Admin.",
  },
  FOCO: {
    label: "FOCO",
    fullName: "Franchise Owned, Company Operated",
    description: "Franchisee-owned location operated by company team.",
  },
};

/** FOFO / FOCO only — franchise payout analytics & settlements */
export function branchHasFranchisePayouts(model?: string | null): boolean {
  return model === "FOFO" || model === "FOCO";
}