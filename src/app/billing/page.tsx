'use client';

import { useState } from 'react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { Check, Sparkles, Zap, Building2, Clock, CreditCard } from 'lucide-react';

type BillingTab = 'plans' | 'history';

interface Plan {
  id: string;
  name: string;
  tagline: string;
  originalPrice: number;
  price: number;
  credits: number;
  videosEstimate: number;
  features: string[];
  popular?: boolean;
  current?: boolean;
}

const plans: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Just getting started',
    originalPrice: 29,
    price: 19,
    credits: 50,
    videosEstimate: 8,
    features: [
      '50 credits (~8 videos)',
      'Standard quality (720p)',
      'Email support',
      'Trending video library',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'For solo creators',
    originalPrice: 79,
    price: 49,
    credits: 150,
    videosEstimate: 25,
    features: [
      '150 credits (~25 videos)',
      'HD quality (720p)',
      'Priority processing',
      'Trending video library',
      'Content scheduling (soon)',
    ],
    popular: true,
  },
  {
    id: 'scale',
    name: 'Scale',
    tagline: 'Best value',
    originalPrice: 149,
    price: 99,
    credits: 400,
    videosEstimate: 65,
    features: [
      '400 credits (~65 videos)',
      'HD quality (720p)',
      'Priority processing',
      'Trending video library',
      'Content scheduling (soon)',
      'Analytics dashboard',
    ],
  },
  {
    id: 'agency',
    name: 'Agency',
    tagline: 'For teams',
    originalPrice: 299,
    price: 199,
    credits: 1000,
    videosEstimate: 165,
    features: [
      '1000 credits (~165 videos)',
      'HD quality (720p)',
      'Fastest processing',
      'Trending video library',
      'Content scheduling (soon)',
      'Analytics dashboard',
      'Up to 5 team members',
      'Dedicated support',
    ],
  },
];

const billingHistory = [
  { id: '1', date: '2024-01-15', description: 'Growth Plan - Monthly', amount: 49, status: 'paid' },
  { id: '2', date: '2023-12-15', description: 'Growth Plan - Monthly', amount: 49, status: 'paid' },
  { id: '3', date: '2023-11-15', description: 'Starter Plan - Monthly', amount: 19, status: 'paid' },
];

export default function BillingPage() {
  const [activeTab, setActiveTab] = useState<BillingTab>('plans');
  const currentPlan = 'growth'; // TODO: Get from user context
  const credits = 87; // TODO: Get from user context

  return (
    <DashboardLayout title="Billing" subtitle="Manage your subscription and credits">
      <div className="p-4 md:p-8">
        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {/* Current Plan */}
          <div className="bg-white border border-[#E5E4E0] rounded-2xl p-6">
            <p className="text-xs font-semibold text-[#999999] uppercase tracking-wide mb-2">
              Current Plan
            </p>
            <h3 className="text-2xl font-bold text-[#1A1A1A] mb-1">
              {plans.find(p => p.id === currentPlan)?.name || 'Free'}
            </h3>
            <p className="text-sm text-[#555555]">
              {currentPlan ? 'Renews on February 15, 2024' : 'No active subscription'}
            </p>
          </div>

          {/* Credits */}
          <div className="bg-white border border-[#E5E4E0] rounded-2xl p-6">
            <p className="text-xs font-semibold text-[#999999] uppercase tracking-wide mb-2">
              Credits
            </p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-[#1A1A1A]">{credits}</h3>
              <span className="text-sm text-[#555555]">available</span>
            </div>
            <p className="text-sm text-[#555555] mt-1">
              1 credit = ~1 second of video. Credits reset monthly.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-6">
          <button
            onClick={() => setActiveTab('plans')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all cursor-pointer ${
              activeTab === 'plans'
                ? 'bg-[#1A1A1A] text-white'
                : 'text-[#555555] hover:text-[#1A1A1A] hover:bg-[#F3F2EE]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Plans
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#1A1A1A] text-white'
                : 'text-[#555555] hover:text-[#1A1A1A] hover:bg-[#F3F2EE]'
            }`}
          >
            <Clock className="w-4 h-4" />
            History
          </button>
        </div>

        {activeTab === 'plans' ? (
          <>
            {/* Launch Special Banner */}
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#1A1A1A] text-white rounded-full text-sm font-medium mb-6">
              <span className="w-2 h-2 rounded-full bg-[#1A7F44] animate-pulse" />
              Launch Special - Limited Time
            </div>

            <h2 className="text-xl font-bold text-[#1A1A1A] mb-1">Choose Your Plan</h2>
            <p className="text-[#555555] mb-6">Select a plan that fits your content creation needs</p>

            {/* Plan Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {plans.map((plan) => {
                const isCurrent = plan.id === currentPlan;
                const Icon = plan.id === 'agency' ? Building2 : plan.id === 'scale' ? Zap : Sparkles;

                return (
                  <div
                    key={plan.id}
                    className={`relative bg-white border rounded-2xl p-6 ${
                      plan.popular
                        ? 'border-[#1A7F44] ring-2 ring-[#1A7F44]/20'
                        : 'border-[#E5E4E0]'
                    }`}
                  >
                    {plan.popular && (
                      <div className="absolute -top-3 right-4 px-3 py-1 bg-[#1A7F44] text-white text-xs font-semibold rounded-full">
                        Most Popular
                      </div>
                    )}

                    <div className="flex items-center gap-3 mb-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        plan.popular ? 'bg-[#E8F5ED]' : 'bg-[#F3F2EE]'
                      }`}>
                        <Icon className={`w-5 h-5 ${plan.popular ? 'text-[#1A7F44]' : 'text-[#555555]'}`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#1A1A1A]">{plan.name}</h3>
                        <p className="text-xs text-[#999999]">{plan.tagline}</p>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-sm text-[#999999] line-through">${plan.originalPrice}</span>
                      <span className="text-3xl font-bold text-[#1A1A1A]">${plan.price}</span>
                      <span className="text-sm text-[#555555]">/month</span>
                    </div>
                    <p className="text-xs text-[#999999] mb-4">1 credit = ~1 second of video</p>

                    <ul className="space-y-2 mb-6">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-[#555555]">
                          <Check className="w-4 h-4 text-[#1A7F44] mt-0.5 shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      className={`w-full py-2.5 rounded-xl font-semibold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#F3F2EE] text-[#999999] cursor-default'
                          : plan.popular
                          ? 'bg-[#1A7F44] text-white hover:bg-[#166639]'
                          : 'bg-[#1A1A1A] text-white hover:bg-[#333333]'
                      }`}
                      disabled={isCurrent}
                    >
                      {isCurrent ? 'Current Plan' : 'Subscribe'}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold text-[#1A1A1A] mb-1">Billing History</h2>
            <p className="text-[#555555] mb-6">View your past invoices and payments</p>

            <div className="bg-white border border-[#E5E4E0] rounded-2xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#E5E4E0]">
                    <th className="text-left text-xs font-semibold text-[#999999] uppercase tracking-wide px-6 py-4">
                      Date
                    </th>
                    <th className="text-left text-xs font-semibold text-[#999999] uppercase tracking-wide px-6 py-4">
                      Description
                    </th>
                    <th className="text-left text-xs font-semibold text-[#999999] uppercase tracking-wide px-6 py-4">
                      Amount
                    </th>
                    <th className="text-left text-xs font-semibold text-[#999999] uppercase tracking-wide px-6 py-4">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {billingHistory.map((item) => (
                    <tr key={item.id} className="border-b border-[#E5E4E0] last:border-b-0">
                      <td className="px-6 py-4 text-sm text-[#555555]">
                        {new Date(item.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4 text-sm text-[#1A1A1A] font-medium">
                        {item.description}
                      </td>
                      <td className="px-6 py-4 text-sm text-[#1A1A1A]">
                        ${item.amount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold bg-[#E8F5ED] text-[#1A7F44] rounded-full">
                          Paid
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
