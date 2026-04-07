'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  History,
  Calendar,
  BarChart3,
  Menu,
  X,
  LogOut,
  HelpCircle,
  Zap,
  CreditCard,
  Users
} from 'lucide-react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

const mainNavItems = [
  { href: '/explore', label: 'Explore', icon: Compass },
  { href: '/history', label: 'History', icon: History },
  { href: '/competitors', label: 'Competitors', icon: Users },
  { href: '/schedule', label: 'Schedule', icon: Calendar, badge: 'Soon' },
];

const secondaryNavItems = [
  { href: '/dashboard', label: 'Dashboard', icon: BarChart3, requiresPlan: 'enterprise' },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const userPlan = 'pro'; // TODO: Get from user context

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/auth/login');
  };

  const renderNavItem = (item: typeof mainNavItems[0] & { badge?: string; requiresPlan?: string }) => {
    // Hide items that require specific plan
    if (item.requiresPlan && item.requiresPlan !== userPlan) {
      return null;
    }

    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
    const Icon = item.icon;
    const isComingSoon = item.badge === 'Soon';

    return (
      <Link
        key={item.href}
        href={isComingSoon ? '#' : item.href}
        onClick={(e) => {
          if (isComingSoon) {
            e.preventDefault();
          } else {
            onNavigate?.();
          }
        }}
        className={`flex items-center px-3 py-2.5 text-sm font-medium transition-all rounded-xl ${
          isActive
            ? 'text-[#1A7F44] bg-[#E8F5ED]'
            : isComingSoon
            ? 'text-[#999999] cursor-default'
            : 'text-[#555555] hover:text-[#1A1A1A] hover:bg-[#F3F2EE]'
        }`}
      >
        <Icon className={`w-[18px] h-[18px] mr-3 ${isActive ? 'text-[#1A7F44]' : ''}`} />
        <span>{item.label}</span>
        {item.badge && (
          <span className={`ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full ${
            item.badge === 'Soon'
              ? 'bg-[#F3F2EE] text-[#999999]'
              : 'bg-[#E8F5ED] text-[#1A7F44]'
          }`}>
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Main Nav */}
      <nav className="flex-1 p-3 space-y-1">
        {mainNavItems.map(renderNavItem)}

        {/* Divider */}
        <div className="pt-4 pb-2">
          <div className="h-px bg-[#E5E4E0]" />
        </div>

        {/* Secondary nav - only show if user has access */}
        {secondaryNavItems.map(renderNavItem)}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-[#E5E4E0] space-y-1">
        <Link
          href="/billing"
          onClick={onNavigate}
          className={`flex items-center px-3 py-2.5 text-sm font-medium transition-all rounded-xl ${
            pathname === '/billing'
              ? 'text-[#1A7F44] bg-[#E8F5ED]'
              : 'text-[#555555] hover:text-[#1A1A1A] hover:bg-[#F3F2EE]'
          }`}
        >
          <CreditCard className={`w-[18px] h-[18px] mr-3 ${pathname === '/billing' ? 'text-[#1A7F44]' : ''}`} />
          Billing
        </Link>
        <Link
          href="/help"
          className="flex items-center px-3 py-2.5 text-sm font-medium text-[#555555] hover:text-[#1A1A1A] hover:bg-[#F3F2EE] rounded-xl transition-all"
        >
          <HelpCircle className="w-[18px] h-[18px] mr-3" />
          Help
        </Link>
        <button
          onClick={handleSignOut}
          className="flex items-center w-full px-3 py-2.5 text-sm font-medium text-[#555555] hover:text-[#1A1A1A] hover:bg-[#F3F2EE] rounded-xl transition-all cursor-pointer"
        >
          <LogOut className="w-[18px] h-[18px] mr-3" />
          Sign out
        </button>
      </div>
    </>
  );
}

export function Sidebar() {
  const [open, setOpen] = useState(false);

  return (
    <Suspense fallback={null}>
      {/* Mobile header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E5E4E0] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#1A7F44] flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="text-base font-bold text-[#1A1A1A]">
            GrowthMaxxing
          </span>
        </div>
        <button onClick={() => setOpen(true)} className="text-[#555555] hover:text-[#1A1A1A] cursor-pointer">
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-64 bg-white border-r border-[#E5E4E0] flex flex-col shadow-xl">
            <div className="p-4 border-b border-[#E5E4E0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#1A7F44] flex items-center justify-center">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <span className="text-base font-bold text-[#1A1A1A]">
                  GrowthMaxxing
                </span>
              </div>
              <button onClick={() => setOpen(false)} className="text-[#555555] hover:text-[#1A1A1A] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden md:flex w-56 bg-white border-r border-[#E5E4E0] h-full flex-col shrink-0">
        <div className="p-4 border-b border-[#E5E4E0]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#1A7F44] flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-base font-bold text-[#1A1A1A]">
              GrowthMaxxing
            </span>
          </div>
        </div>
        <SidebarContent />
      </div>
    </Suspense>
  );
}
