import React from 'react';
import { ShieldAlert, Activity, AlertTriangle, CheckCircle } from 'lucide-react';

const metrics = [
  { 
    id: 1, 
    title: "Global Threat Score", 
    value: "84/100", 
    subtitle: "+12% from last hour", 
    icon: <ShieldAlert className="w-6 h-6 text-red-500" />,
    border: "border-red-500"
  },
  { 
    id: 2, 
    title: "Anomalies Detected", 
    value: "1,204", 
    subtitle: "Past 24 hours", 
    icon: <Activity className="w-6 h-6 text-blue-500" />,
    border: "border-blue-500"
  },
  { 
    id: 3, 
    title: "Active Incidents", 
    value: "3", 
    subtitle: "Requires immediate attention", 
    icon: <AlertTriangle className="w-6 h-6 text-amber-500" />,
    border: "border-amber-500"
  },
  { 
    id: 4, 
    title: "Resolved Incidents", 
    value: "45", 
    subtitle: "Auto-mitigated by AI", 
    icon: <CheckCircle className="w-6 h-6 text-emerald-500" />,
    border: "border-emerald-500"
  }
];

export const DashboardCards = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      {metrics.map((metric) => (
        <div key={metric.id} className={`bg-gray-800 rounded-xl p-6 border-l-4 ${metric.border} shadow-lg flex items-center justify-between`}>
          <div>
            <p className="text-gray-400 text-sm font-medium mb-1">{metric.title}</p>
            <h3 className="text-3xl font-bold text-white mb-1">{metric.value}</h3>
            <p className="text-gray-500 text-xs">{metric.subtitle}</p>
          </div>
          <div className="bg-gray-700/50 p-3 rounded-lg">
            {metric.icon}
          </div>
        </div>
      ))}
    </div>
  );
};