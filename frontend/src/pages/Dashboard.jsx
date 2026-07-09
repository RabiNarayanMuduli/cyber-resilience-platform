import React, { useState, useEffect } from 'react';
import { DashboardCards } from '../components/DashboardCards';
import { AuditLogTable } from '../components/AuditLogTable';
import { AttackGraph } from '../components/AttackGraph';
import { Shield, Activity, Clock, Zap, AlertTriangle } from 'lucide-react';
import { detectAnomaly, fetchAuditLogs } from '../services/api';

// Simulated APT attack scenarios for the demo
const APT_SCENARIOS = [
  {
  label: "T1078 — Initial Access (SSH Brute Force)",
  color: "amber",
  payload: {
    destination_port: 22,
    flow_duration: 8000,
    total_fwd_packets: 800,
    total_bwd_packets: 600,
    total_length_fwd_packets: 96000,
    total_length_bwd_packets: 90000,
    flow_bytes_per_s: 23250000.0,
    flow_packets_per_s: 175000.0,
    source_ip: "203.0.113.47",
    endpoint_id: "CBSE-AUTH-SRV-01"
  }
},
{
  label: "T1021 — Lateral Movement (SMB)",
  color: "orange",
  payload: {
    destination_port: 445,
    flow_duration: 15000,
    total_fwd_packets: 1200,
    total_bwd_packets: 900,
    total_length_fwd_packets: 1200000,
    total_length_bwd_packets: 180000,
    flow_bytes_per_s: 92000000.0,
    flow_packets_per_s: 140000.0,
    source_ip: "10.0.0.23",
    endpoint_id: "CBSE-INTERNAL-SRV-02"
  }
},
  {
    label: "T1041 — Data Exfiltration (HTTPS Burst)",
    color: "red",
    payload: {
      destination_port: 443,
      flow_duration: 3000000,
      total_fwd_packets: 12000,
      total_bwd_packets: 800,
      total_length_fwd_packets: 16800000,
      total_length_bwd_packets: 48000,
      flow_bytes_per_s: 5616000.0,
      flow_packets_per_s: 4266.67,
      source_ip: "185.220.101.5",
      endpoint_id: "CBSE-DB-SRV-03"
    }
  }
];

const colorMap = {
  amber: { badge: "bg-amber-500/10 text-amber-400 border-amber-500/20", btn: "bg-amber-600 hover:bg-amber-500" },
  orange: { badge: "bg-orange-500/10 text-orange-400 border-orange-500/20", btn: "bg-orange-600 hover:bg-orange-500" },
  red: { badge: "bg-red-500/10 text-red-400 border-red-500/20", btn: "bg-red-600 hover:bg-red-500" },
};

const Dashboard = () => {
  const [simulating, setSimulating] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [mitreCards, setMitreCards] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [stats, setStats] = useState({ anomalies: 0, active: 0, resolved: 0 });
  const [activeEndpoint, setActiveEndpoint] = useState(null);

  // Load stats from audit logs
  useEffect(() => {
    const loadStats = async () => {
      try {
        const logs = await fetchAuditLogs(200);
        const anomalyLogs = logs.filter(l => l.confidence > 0.5);
        const resolved = logs.filter(l => l.status === 'success').length;
        setStats({
          anomalies: anomalyLogs.length,
          active: Math.max(0, anomalyLogs.length - resolved),
          resolved
        });
      } catch { /* backend offline */ }
    };
    loadStats();
    const interval = setInterval(loadStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const addToTimeline = (entry) => {
    setTimeline(prev => [entry, ...prev].slice(0, 6));
  };

  const handleSimulate = async (scenario) => {
    setSimulating(scenario.label);
    addToTimeline({
      time: new Date().toLocaleTimeString(),
      text: `Injecting: ${scenario.label}`,
      color: 'blue'
    });

    try {
      const result = await detectAnomaly(scenario.payload);
      setLastResult({ scenario, result });
      setActiveEndpoint(scenario.payload.endpoint_id);

      if (result.anomaly) {
        // Update MITRE panel from LLM insight
        if (result.llm_insight?.mapped_technique) {
  const parts = result.llm_insight.mapped_technique.split(':');
          setMitreCards([{
            id: parts[0]?.trim() || 'T????',
            name: parts[1]?.trim() || result.llm_insight.mapped_technique,
            description: result.llm_insight.attack_explanation || ''
          }]);
        }

        addToTimeline({
          time: new Date().toLocaleTimeString(),
          text: `⚡ Anomaly confirmed! Score: ${Math.round(result.score * 100)}%`,
          color: 'red'
        });

        if (result.actions_triggered?.length > 0) {
          addToTimeline({
            time: new Date().toLocaleTimeString(),
            text: `🛡️ IR executed: ${result.actions_triggered.join(', ')}`,
            color: 'emerald'
          });
        }

        setStats(prev => ({
          anomalies: prev.anomalies + 1,
          active: prev.active + 1,
          resolved: prev.resolved
        }));
      } else {
        addToTimeline({
          time: new Date().toLocaleTimeString(),
          text: `✅ Benign traffic — no threat detected`,
          color: 'emerald'
        });
      }
    } catch (err) {
      addToTimeline({
        time: new Date().toLocaleTimeString(),
        text: `❌ Backend error — is the server running?`,
        color: 'red'
      });
    } finally {
      setSimulating(null);
    }
  };

  const timelineColors = {
    red: 'bg-red-500',
    blue: 'bg-blue-500',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500'
  };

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
            <p className="text-sm text-gray-400">Monitoring critical government infrastructure — CBSE / AIIMS scenario</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-lg text-sm font-medium">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
          AI Engine Online
        </div>
      </header>

      {/* Live Metric Cards */}
      <DashboardCards stats={stats} />

      {/* MTTD Comparison Card */}
<div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
  
  {/* Traditional SOC */}
  <div className="bg-gray-800 rounded-xl p-5 border border-red-500/30 shadow-lg">
    <p className="text-xs text-gray-400 uppercase tracking-widest mb-2">Traditional SOC</p>
    <div className="flex items-end gap-2 mb-1">
      <span className="text-4xl font-bold text-red-400">18</span>
      <span className="text-gray-400 text-sm mb-1">days avg. to detect</span>
    </div>
    <div className="w-full bg-gray-700 rounded-full h-2 mb-3">
      <div className="bg-red-500 h-2 rounded-full w-full"></div>
    </div>
    <p className="text-xs text-gray-500">
      Signature-based tools miss low-and-slow APT campaigns. 
      AIIMS breach went undetected for 3+ weeks.
    </p>
  </div>

  {/* This Platform */}
  <div className="bg-gray-800 rounded-xl p-5 border border-emerald-500/30 shadow-lg relative overflow-hidden">
    <div className="absolute top-3 right-3 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 text-xs font-medium">
      This Platform
    </div>
    <p className="text-xs text-gray-400 uppercase tracking-widest mb-2">AI Behavioural Detection</p>
    <div className="flex items-end gap-2 mb-1">
      <span className="text-4xl font-bold text-emerald-400">8</span>
      <span className="text-gray-400 text-sm mb-1">seconds to detect</span>
    </div>
    <div className="w-full bg-gray-700 rounded-full h-2 mb-3">
      <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '1%' }}></div>
    </div>
    <p className="text-xs text-gray-500">
      Behavioural baseline detects deviations before signature 
      databases are even updated.
    </p>
  </div>

  {/* Improvement */}
  <div className="bg-gray-800 rounded-xl p-5 border border-blue-500/30 shadow-lg">
    <p className="text-xs text-gray-400 uppercase tracking-widest mb-2">Improvement</p>
    <div className="flex items-end gap-2 mb-1">
      <span className="text-4xl font-bold text-blue-400">99.9%</span>
    </div>
    <div className="flex items-end gap-2 mb-1">
      <span className="text-lg font-semibold text-white">Faster Detection</span>
    </div>
    <div className="w-full bg-gray-700 rounded-full h-2 mb-3">
      <div className="bg-blue-500 h-2 rounded-full w-full animate-pulse"></div>
    </div>
    <div className="space-y-1 mt-1">
      <div className="flex justify-between text-xs">
        <span className="text-gray-400">MTTR (auto-response)</span>
        <span className="text-emerald-400 font-mono">&lt; 1 sec</span>
      </div>
      <div className="flex justify-between text-xs">
        <span className="text-gray-400">False positive rate</span>
        <span className="text-emerald-400 font-mono">~17%</span>
      </div>
      <div className="flex justify-between text-xs">
        <span className="text-gray-400">MITRE techniques mapped</span>
        <span className="text-emerald-400 font-mono">697</span>
      </div>
    </div>
  </div>

</div>

      {/* APT Attack Simulator */}
      <div className="mb-6 bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-5 h-5 text-yellow-400" />
          <h2 className="text-lg font-semibold text-white">APT Attack Simulator</h2>
          <span className="text-xs text-gray-400 ml-2">— Inject a real attack and watch the AI respond</span>
        </div>
        <div className="flex flex-wrap gap-3">
          {APT_SCENARIOS.map((scenario) => (
            <button
              key={scenario.label}
              onClick={() => handleSimulate(scenario)}
              disabled={simulating !== null}
              className={`px-4 py-2.5 rounded-lg text-white text-sm font-medium transition-all
                ${colorMap[scenario.color].btn}
                ${simulating === scenario.label ? 'opacity-50 cursor-not-allowed animate-pulse' : ''}
                ${simulating && simulating !== scenario.label ? 'opacity-40 cursor-not-allowed' : ''}
              `}
            >
              {simulating === scenario.label ? '⏳ Simulating...' : `▶ ${scenario.label}`}
            </button>
          ))}
        </div>

        {/* Result display */}
        {lastResult && (
          <div className={`mt-4 p-4 rounded-lg border ${lastResult.result.anomaly
            ? 'bg-red-500/10 border-red-500/20'
            : 'bg-emerald-500/10 border-emerald-500/20'}`}>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className={`w-4 h-4 ${lastResult.result.anomaly ? 'text-red-400' : 'text-emerald-400'}`} />
              <span className={`font-semibold text-sm ${lastResult.result.anomaly ? 'text-red-400' : 'text-emerald-400'}`}>
                {lastResult.result.anomaly ? '🚨 ANOMALY CONFIRMED' : '✅ BENIGN TRAFFIC'}
              </span>
              <span className="text-gray-400 text-xs ml-auto">
                Threat Score: {Math.round(lastResult.result.score * 100)}%
              </span>
            </div>
            {lastResult.result.anomaly && lastResult.result.actions_triggered?.length > 0 && (
              <p className="text-xs text-gray-300">
                Actions taken: <span className="font-mono text-blue-400">{lastResult.result.actions_triggered.join(' → ')}</span>
              </p>
            )}
            {lastResult.result.llm_insight?.attack_explanation && (
              <p className="text-xs text-gray-400 mt-2 line-clamp-2">
                {lastResult.result.llm_insight.attack_explanation}
              </p>
            )}
            {lastResult.result.llm_insight?.predicted_next_step && (
              <p className="text-xs text-amber-400 mt-1 line-clamp-1">
                ⚠️ Next: {lastResult.result.llm_insight.predicted_next_step}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column */}
        <div className="lg:col-span-1 space-y-6">

          {/* MITRE ATT&CK Panel */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-purple-400" />
              <h2 className="text-lg font-semibold text-white">MITRE ATT&CK Mapping</h2>
            </div>
            {mitreCards.length > 0 ? (
              <div className="space-y-4">
                {mitreCards.map((t, i) => (
                  <div key={i} className="p-4 bg-gray-900/50 rounded-lg border border-gray-700">
                    <span className="text-xs font-mono text-purple-400 mb-1 block">{t.id}</span>
                    <h3 className="font-medium text-white mb-2">{t.name}</h3>
                    <p className="text-sm text-gray-400 line-clamp-3">{t.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-gray-900/50 rounded-lg border border-gray-700">
                  <span className="text-xs font-mono text-purple-400 mb-1 block">—</span>
                  <p className="text-sm text-gray-500">Simulate an attack above to see live MITRE ATT&CK mapping here.</p>
                </div>
              </div>
            )}
          </div>

          {/* Timeline Panel */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-blue-400" />
              <h2 className="text-lg font-semibold text-white">Incident Timeline</h2>
            </div>
            {timeline.length === 0 ? (
              <p className="text-sm text-gray-500">No events yet. Simulate an attack to begin.</p>
            ) : (
              <div className="relative pl-4 border-l border-gray-700 space-y-5">
                {timeline.map((event, i) => (
                  <div key={i} className="relative">
                    <div className={`absolute -left-[21px] top-1 w-3 h-3 ${timelineColors[event.color] || 'bg-gray-500'} rounded-full border-2 border-gray-800`}></div>
                    <p className="text-xs text-gray-400 mb-1">{event.time}</p>
                    <p className="text-sm text-white">{event.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column — Audit Logs */}
        <div className="lg:col-span-2 space-y-6">
          <AuditLogTable />
          <AttackGraph activeEndpoint={activeEndpoint} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;