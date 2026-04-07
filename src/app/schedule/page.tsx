'use client';

import DashboardLayout from '@/components/layout/dashboard-layout';
import { Calendar, Bell, ArrowRight } from 'lucide-react';

export default function SchedulePage() {
  return (
    <DashboardLayout title="Schedule" subtitle="Schedule posts to your social accounts">
      <div className="p-4 md:p-8">
        <div className="max-w-lg mx-auto text-center py-16">
          <div className="w-20 h-20 rounded-2xl bg-[#E8F5ED] flex items-center justify-center mx-auto mb-6">
            <Calendar className="w-10 h-10 text-[#1A7F44]" />
          </div>

          <h2 className="text-2xl font-bold text-[#1A1A1A] mb-3">
            Coming Soon
          </h2>

          <p className="text-[#555555] mb-8 max-w-md mx-auto">
            Connect your TikTok, Instagram, and other social accounts to schedule
            your cloned videos for automatic posting.
          </p>

          <div className="bg-white border border-[#E5E4E0] rounded-2xl p-6 text-left mb-6">
            <h3 className="font-semibold text-[#1A1A1A] mb-4">What you&apos;ll be able to do:</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#E8F5ED] flex items-center justify-center shrink-0 mt-0.5">
                  <div className="w-2 h-2 rounded-full bg-[#1A7F44]" />
                </div>
                <span className="text-[#555555]">Connect TikTok, Instagram, YouTube, and more</span>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#E8F5ED] flex items-center justify-center shrink-0 mt-0.5">
                  <div className="w-2 h-2 rounded-full bg-[#1A7F44]" />
                </div>
                <span className="text-[#555555]">Schedule posts for optimal engagement times</span>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#E8F5ED] flex items-center justify-center shrink-0 mt-0.5">
                  <div className="w-2 h-2 rounded-full bg-[#1A7F44]" />
                </div>
                <span className="text-[#555555]">Add captions, hashtags, and mentions</span>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-[#E8F5ED] flex items-center justify-center shrink-0 mt-0.5">
                  <div className="w-2 h-2 rounded-full bg-[#1A7F44]" />
                </div>
                <span className="text-[#555555]">View analytics and performance</span>
              </li>
            </ul>
          </div>

          <button className="inline-flex items-center gap-2 px-6 py-3 bg-[#1A1A1A] text-white font-semibold rounded-xl hover:bg-[#333333] transition-colors cursor-pointer">
            <Bell className="w-4 h-4" />
            Notify me when ready
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
