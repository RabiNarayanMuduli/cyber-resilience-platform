import React from 'react';
import { DashboardCards } from '../components/DashboardCards';
import { AuditLogTable } from '../components/AuditLogTable';
import { Shield, Activity, Clock } from 'lucide-react';

const Dashboard = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-6 font-sans">
      
      {/* Header */}
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">AI Cyber Resilience Platform</h1>
            <p className="text-sm text-gray-400">System is actively monitoring network traffic.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-lg text-sm font-medium">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
          AI Engine Online
        </div>
      </header>

      {/* Top Row: Metric Cards */}
      <DashboardCards />

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: MITRE & Timeline (Takes up 1/3 width on large screens) */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* MITRE ATT&CK Panel */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-purple-400" />
              <h2 className="text-lg font-semibold text-white">MITRE ATT&CK Mapping</h2>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-gray-900/50 rounded-lg border border-gray-700">
                <span className="text-xs font-mono text-purple-400 mb-1 block">T1003</span>
                <h3 className="font-medium text-white mb-2">OS Credential Dumping</h3>
                <p className="text-sm text-gray-400 line-clamp-3">
                  Adversaries may attempt to dump credentials to obtain account login and credential material...
                </p>
              </div>
               <div className="p-4 bg-gray-900/50 rounded-lg border border-gray-700">
                <span className="text-xs font-mono text-purple-400 mb-1 block">T1046</span>
                <h3 className="font-medium text-white mb-2">Network Service Discovery</h3>
                <p className="text-sm text-gray-400 line-clamp-3">
                  Adversaries may attempt to get a listing of services running on remote hosts...
                </p>
              </div>
            </div>
          </div>

          {/* Timeline Panel */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-blue-400" />
              <h2 className="text-lg font-semibold text-white">Incident Timeline</h2>
            </div>
            <div className="relative pl-4 border-l border-gray-700 space-y-6">
              <div className="relative">
                <div className="absolute -left-[21px] top-1 w-3 h-3 bg-red-500 rounded-full border-2 border-gray-800"></div>
                <p className="text-xs text-gray-400 mb-1">10:21 AM</p>
                <p className="text-sm text-white">Critical anomaly detected on endpoint SRV-DB-01.</p>
              </div>
              <div className="relative">
                <div className="absolute -left-[21px] top-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-gray-800"></div>
                <p className="text-xs text-gray-400 mb-1">10:21 AM</p>
                <p className="text-sm text-white">Llama 3 mapping threat to T1003.</p>
              </div>
              <div className="relative">
                <div className="absolute -left-[21px] top-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-gray-800"></div>
                <p className="text-xs text-gray-400 mb-1">10:22 AM</p>
                <p className="text-sm text-white">IR Engine executed isolation protocol.</p>
              </div>
            </div>
          </div>
          
        </div>

        {/* Right Column: Audit Logs (Takes up 2/3 width on large screens) */}
        <div className="lg:col-span-2">
          <AuditLogTable />
        </div>

      </div>
    </div>
  );
};

export default Dashboard;