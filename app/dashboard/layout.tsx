import type React from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { HeaderNav } from "@/components/header-nav";
import { NextAuthProtectedRoute } from "@/components/NextAuthProtectedRoute";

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
            <main className="flex-1 overflow-auto p-6 bg-gray-50">
              {children}
            </main>
          </div>
        </SidebarProvider>
      </div>
    </NextAuthProtectedRoute>
  );
}
