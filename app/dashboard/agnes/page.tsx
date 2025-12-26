'use client';

import AgnesChat from '@/components/AgnesChat';
import { Sparkles } from 'lucide-react';

export default function DashboardAgnesPage() {
  return (
    <div className="flex-1 space-y-8 p-6 pt-6">
      {/* Header Section */}
      <div className="flex items-center justify-between space-y-2 relative">
        <div className="relative z-10">
          <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/10 to-pink-600/10 rounded-3xl blur-2xl -z-10"></div>
          <div className="flex items-center gap-3">
            <h2 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent animate-gradient">
              Agnes IA
            </h2>
            <Sparkles className="h-8 w-8 text-purple-500 animate-pulse" />
          </div>
          <p className="text-gray-600 mt-3 text-lg font-medium">
            Sua assistente inteligente para responder perguntas sobre produtos, processos e muito mais
          </p>
        </div>
      </div>

      {/* Chat Component */}
      <div className="max-w-5xl">
      <AgnesChat />
      </div>
    </div>
  );
}

