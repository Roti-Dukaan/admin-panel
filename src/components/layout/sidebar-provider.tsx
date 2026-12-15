"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { Sidebar } from "@/components/sidebar/Sidebar"
import { cn } from "@/lib/utils"

export const SIDEBAR_ROUTES = [
  "/dashboard", "/orders", "/kitchen", "/kitchen-production", "/deliveries", "/menu",
  "/customers", "/subscription-plans", "/subscriptions",
  "/subscription-operations", "/delivery-slots", "/reports", "/settings", "/admin",
  "/audit-logs", "/branches", "/states", "/cities", "/areas", "/branch/dashboard", "/branch/orders", "/branch/counter",
  "/branch/kitchen", "/branch/subscription-dispatch", "/branch/production", "/branch/menu",
  "/branch/inventory", "/branch/stock", "/branch/finance", "/branch/vendors", "/branch/payouts", "/branch/recipes", "/branch/delivery", "/branch/dispatch", "/branch/delivery-partners", "/branch/delivery-boys", "/branch/settings",
  "/inventory",
  "/branch/customers", "/branch/team", "/branch/reports", "/branch/profile",
  "/branch-inventory", "/support", "/branch/support", "/dispatch", "/cms", "/cms/banners", "/mobile-app", "/contact-messages",
  "/coupons", "/referrals", "/finance", "/recipes",
  "/branch/recipes",
]

export function isSidebarRoute(pathname: string): boolean {
  return SIDEBAR_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  )
}

interface SidebarContextValue {
  mobileOpen: boolean
  setMobileOpen: React.Dispatch<React.SetStateAction<boolean>>
}

export const SidebarContext = React.createContext<SidebarContextValue>({
  mobileOpen: false,
  setMobileOpen: () => {},
})

export function useSidebarMobile() {
  return React.useContext(SidebarContext)
}

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)

  React.useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const showSidebar = isSidebarRoute(pathname)

  if (!showSidebar) {
    return <SidebarContext.Provider value={{ mobileOpen, setMobileOpen }}>{children}</SidebarContext.Provider>
  }

  return (
    <SidebarContext.Provider value={{ mobileOpen, setMobileOpen }}>
      <div className="min-h-screen overflow-x-hidden bg-gray-50/50">
        <Sidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed((prev) => !prev)}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />
        <main
          className={cn(
            "transition-all duration-300",
            "lg:ml-[260px]",
            collapsed && "lg:ml-[72px]"
          )}
        >
          {children}
        </main>
      </div>
    </SidebarContext.Provider>
  )
}