import React, { useState, useEffect } from 'react';
import { fetchAuditLogs } from '../services/api';

const FALLBACK_LOGS = [
  { id: 1, time: "10:21:37 AM", action: "isolate_endpoint", reason: "Critical anomaly matching T1003", confidence: 0.95, status: "success" },
  { id: 2, time: "10:15:12 AM", action: "block_ip", reason: "Multiple failed login spikes", confidence: 0.88, status: "success" },
  { id: 3, time: "09:42:05 AM", action: "rate_limit_ip", reason: "High port scan activity", confidence: 0.76, status: "pending" },
  { id: 4, time: "08:11:22 AM", action: "notify_soc", reason: "Unusual data egress volume", confidence: 0.91, status: "success" },
];

const StatusBadge = ({ status }) => {
  const styles = {
    success: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    pending: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    failed: "bg-red-500/10 text-red-500 border-red-500/20"
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${styles[status] || styles.pending}`}>
      {status.toUpperCase()}
    </span>
  );
};

const formatTime = (isoString) => {
  try {
    return new Date(isoString).toLocaleTimeString();
  } catch {
    return isoString;
  }
};

export const AuditLogTable = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const data = await fetchAuditLogs(50);
        setLogs(data.length > 0 ? data : FALLBACK_LOGS);
        setError(null);
      } catch (err) {
        console.warn('Backend not reachable, using demo data:', err.message);
        setLogs(FALLBACK_LOGS);
        setError('Backend offline — showing demo data');
      } finally {
        setLoading(false);
      }
    };

    loadLogs();
    // Poll every 10 seconds for live updates
    const interval = setInterval(loadLogs, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-gray-800 rounded-xl shadow-lg border border-gray-700 overflow-hidden">
      <div className="p-5 border-b border-gray-700 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">IR Execution Logs</h2>
        <div className="flex items-center gap-2">
          {loading && (
            <span className="text-xs text-gray-400 animate-pulse">Fetching…</span>
          )}
          {error && (
            <span className="text-xs text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">
              {error}
            </span>
          )}
          {!loading && !error && (
            <span className="text-xs text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
              Live
            </span>
          )}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-400">
          <thead className="bg-gray-900/50 text-gray-300">
            <tr>
              <th className="px-6 py-4 font-medium">Time</th>
              <th className="px-6 py-4 font-medium">Action</th>
              <th className="px-6 py-4 font-medium">Reason</th>
              <th className="px-6 py-4 font-medium">Confidence</th>
              <th className="px-6 py-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {logs.map((log, idx) => (
              <tr key={log._id || log.id || idx} className="hover:bg-gray-700/30 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  {log.timestamp ? formatTime(log.timestamp) : log.time}
                </td>
                <td className="px-6 py-4 font-mono text-blue-400">{log.action}</td>
                <td className="px-6 py-4">{log.reason}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${Math.round(log.confidence * 100)}%` }}
                      ></div>
                    </div>
                    <span>{Math.round(log.confidence * 100)}%</span>
                  </div>
                </td>
                <td className="px-6 py-4"><StatusBadge status={log.status} /></td>
              </tr>
            ))}
            {!loading && logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                  No audit logs yet. Send a detection request to populate this table.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};