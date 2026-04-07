'use client';

import { ReactNode } from 'react';
import { Sidebar } from './sidebar';

interface DashboardLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  headerContent?: ReactNode;
}

export default function DashboardLayout({ children, title, subtitle, headerContent }: DashboardLayoutProps) {
  return (
    <div className="flex h-screen bg-[#FAFAF8] overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden pt-14 md:pt-0">
        {(title || headerContent) && (
          <div className="px-4 md:px-8 py-4 md:py-5 border-b border-[#E5E4E0] bg-white shrink-0">
            {title && (
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl md:text-2xl font-bold text-[#1A1A1A]">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-sm text-[#555555] mt-1">{subtitle}</p>
                  )}
                </div>
                {headerContent}
              </div>
            )}
            {!title && headerContent}
          </div>
        )}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
