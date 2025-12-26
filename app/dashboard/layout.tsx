import type React from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { HeaderNav } from "@/components/header-nav";
import { NextAuthProtectedRoute } from "@/components/NextAuthProtectedRoute";
import FloatingAgnes from "@/components/FloatingAgnes";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <NextAuthProtectedRoute>
      <div className="flex h-screen overflow-hidden bg-background">
        <SidebarProvider defaultOpen={true}>
          <AppSidebar />
          <div className="flex-1 flex flex-col overflow-hidden">
            <HeaderNav />
            <main className="flex-1 overflow-auto p-4 pt-4 bg-gradient-to-br from-slate-50 via-white to-purple-50/30">
              <div className="max-w-7xl mx-auto">
              {children}
              </div>
            </main>
          </div>
        </SidebarProvider>
        <FloatingAgnes />
      </div>
    </NextAuthProtectedRoute>
  );
}
