"use client";

import { Bell, Search, Settings, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export function HeaderNav() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <header className="top-0 z-40 w-full bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/80 border-b border-purple-100/50 shadow-sm">
        <div className="container flex flex-col items-center py-2">
          <div className="h-12 w-auto mb-2 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl blur-xl -z-10"></div>
              <img
              src="/images/loop-logo-gradient (1).png"
              alt="Loop"
              className="h-full w-auto object-contain drop-shadow-lg"
              />
            </div>
          <div className="w-full flex items-center justify-between px-4">
            <div className="relative flex-1 max-w-md group">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-100 to-pink-100 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm"></div>
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-purple-400 z-10" />
              <Input
                placeholder="Buscar leads, propostas..."
                className="pl-12 pr-4 h-12 w-full bg-white/80 border-purple-200/50 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl shadow-sm backdrop-blur-sm transition-all duration-300 relative z-10"
              />
            </div>
            <div className="flex items-center space-x-4 ml-4">
              <div className="h-8 w-8 rounded-full bg-gray-200 animate-pulse"></div>
          </div>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="top-0 z-40 w-full bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/80 border-b border-purple-100/50 shadow-sm">
      <div className="container flex flex-col items-center py-2">
          <div className="h-12 w-auto mb-2 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl blur-xl -z-10"></div>
            <img
              src="/images/loop-logo-gradient (1).png"
              alt="Loop"
              className="h-full w-auto object-contain drop-shadow-lg"
            />
          </div>
          <div className="w-full flex items-center justify-between px-4">
            <div className="relative flex-1 max-w-md group">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-100 to-pink-100 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm"></div>
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-purple-400 z-10" />
            <Input
              placeholder="Buscar leads, propostas..."
                className="pl-12 pr-4 h-12 w-full bg-white/80 border-purple-200/50 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl shadow-sm backdrop-blur-sm transition-all duration-300 relative z-10"
            />
          </div>
          <div className="flex items-center space-x-4 ml-4">
          {/* <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-4 w-4" />
            <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs">
              3
            </Badge>
          </Button> */}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarImage
                    src={
                      session?.user?.image || "/images/avatar-placeholder.png"
                    }
                    alt={session?.user?.name || "Avatar"}
                  />
                  <AvatarFallback>
                    {session?.user?.name
                      ? session.user.name.charAt(0).toUpperCase()
                      : "U"}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {session?.user?.name || "Admin User"}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {session?.user?.email || "admin@empresa.com"}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link
                  href="/dashboard/perfil"
                  className="flex w-full cursor-pointer"
                >
                  <User className="mr-2 h-4 w-4" />
                  <span>Perfil</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href="/dashboard/conta"
                  className="flex w-full cursor-pointer"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Configurações</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                onClick={() => signOut({ callbackUrl: "/login" })}
              >
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
