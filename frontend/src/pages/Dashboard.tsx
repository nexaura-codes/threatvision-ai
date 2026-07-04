import React, { useEffect, useState } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { MetricCard } from '../components/shared/MetricCard';
import { ScoreBar } from '../components/shared/ScoreBar';
import { Badge } from '../components/shared/Badge';
import { LoadingSpinner } from '../components/shared/LoadingSpinner';
import { analyticsAPI, threatsAPI } from '../services/api';
import { ThreatReport } from '../types';
import { 
  ShieldAlert, UserCheck, AlertTriangle, Users, 
  MapPin, ShieldAlert as AlertIcon, RefreshCw, TrendingUp 
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  Tooltip, PieChart, Pie, Cell, Legend 
} from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import L from 'leaflet';

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [tickerThreats, setTickerThreats] = useState<ThreatReport[]>([]);
  const [recentThreats, setRecentThreats] = useState<ThreatReport[]>([]);
  const [topDanger, setTopDanger] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchDashboardData = async () => {
    try {
      const [statsData, trendsData, topData, feedData] = await Promise.all([
        analyticsAPI.getDashboard(),
        analyticsAPI.getTrends(),
        analyticsAPI.getTopIndicators(),
        threatsAPI.getThreats({ limit: 10 }),
      ]);
      setStats(statsData);
      setTrends(trendsData);
      setTopDanger(topData.top_indicators || []);
      setRecentThreats(feedData || []);
      setTickerThreats(feedData.slice(0, 5) || []);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    
    // Poll every 30 seconds for live updates
    const pollInterval = setInterval(() => {
      fetchDashboardData();
    }, 30000);
    
    return () => clearInterval(pollInterval);
  }, [refreshKey]);

  if (loading || !stats) {
    return <LoadingSpinner message="Initializing Threat Monitor..." fullPage />;
  }

  // Formatting Pie Chart Data
  const COLORS = ['#a855f7', '#6366f1', '#14b8a6', '#f59e0b', '#ef4444'];
  const pieData = Object.entries(stats.category_breakdown).map(([name, value]) => ({
    name,
    value,
  }));

  // Heatmap helper (simulated weekly matrix)
  const heatmapData = [
    { day: 'Mon', Critical: 2, High: 5, Medium: 8 },
    { day: 'Tue', Critical: 1, High: 3, Medium: 12 },
    { day: 'Wed', Critical: 4, High: 6, Medium: 9 },
    { day: 'Thu', Critical: 3, High: 4, Medium: 15 },
    { day: 'Fri', Critical: 5, High: 8, Medium: 10 },
    { day: 'Sat', Critical: 1, High: 2, Medium: 4 },
    { day: 'Sun', Critical: 0, High: 1, Medium: 3 },
  ];

  // Map Coordinates coordinates matching typical regions
  const mapThreatLocations = [
    { name: 'United States', coords: [37.0902, -95.7129], count: 140, severity: 'critical' },
    { name: 'India', coords: [20.5937, 78.9629], count: 210, severity: 'critical' },
    { name: 'United Kingdom', coords: [55.3781, -3.4360], count: 85, severity: 'high' },
    { name: 'Germany', coords: [51.1657, 10.4515], count: 62, severity: 'medium' },
    { name: 'Singapore', coords: [1.3521, 103.8198], count: 98, severity: 'high' },
    { name: 'Australia', coords: [-25.2744, 133.7751], count: 40, severity: 'low' },
  ];

  return (
    <PageWrapper>
      {/* Ticker Row */}
      <div className="glass border border-purple-500/10 rounded-xl px-4 py-2 flex items-center gap-3 overflow-hidden shadow-inner bg-purple-950/5">
        <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/20 text-[10px] font-extrabold uppercase tracking-widest animate-pulse shrink-0">
          Live feed
        </span>
        <div className="flex-1 overflow-hidden relative h-5">
          <div className="absolute flex gap-10 whitespace-nowrap animate-[marquee_20s_linear_infinite] hover:pause">
            {tickerThreats.length > 0 ? (
              tickerThreats.map((threat) => (
                <div key={threat.id} className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-purple-400">{threat.indicator_value}</span>
                  <span className="text-slate-500">({threat.category})</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500"></span>
                  <span className="text-[10px] text-slate-400 font-semibold">{threat.confidence_score}% risk</span>
                </div>
              ))
            ) : (
              <span className="text-xs text-slate-500">No active incidents reported in this scan window</span>
            )}
          </div>
        </div>
        <button 
          onClick={() => setRefreshKey(prev => prev + 1)}
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          title="Refresh Board"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard
          title="Total Threat Reports"
          value={stats.total_threats}
          icon={ShieldAlert}
          description="Cumulative database indicator count"
          trend={{ value: '+8.4%', isPositive: true }}
          glowColor="purple"
        />
        <MetricCard
          title="Verified Malicious"
          value={stats.verified_malicious}
          icon={AlertIcon}
          description="Score >= 75 confidence match"
          trend={{ value: '+14.2%', isPositive: false }}
          glowColor="red"
        />
        <MetricCard
          title="Suspicious Nodes"
          value={stats.suspicious}
          icon={AlertTriangle}
          description="Score 40-74 review pending"
          trend={{ value: '-2.1%', isPositive: true }}
          glowColor="yellow"
        />
        <MetricCard
          title="Active Intelligence Nodes"
          value={stats.community_members}
          icon={Users}
          description="Registered security operators"
          trend={{ value: '+24.5%', isPositive: true }}
          glowColor="green"
        />
      </div>

      {/* Primary Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Area Chart (Col 1-2) */}
        <div className="glass border border-slate-800/60 rounded-2xl p-5 lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <TrendingUp size={18} className="text-purple-400" />
              <span>Threat Occurrence Trends (Last 30 Days)</span>
            </h3>
          </div>
          <div className="h-72 w-full">
            {trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPhish" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorMal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#475569" fontSize={10} tickLine={false} />
                  <YAxis stroke="#475569" fontSize={10} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#cbd5e1' }}
                    labelClassName="text-slate-400 font-bold"
                  />
                  <Area type="monotone" dataKey="Phishing" stroke="#a855f7" fillOpacity={1} fill="url(#colorPhish)" strokeWidth={2} stackId="1" />
                  <Area type="monotone" dataKey="Malware" stroke="#6366f1" fillOpacity={1} fill="url(#colorMal)" strokeWidth={2} stackId="1" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-xs">No trend data available</div>
            )}
          </div>
        </div>

        {/* Category breakdown (Col 3) */}
        <div className="glass border border-slate-800/60 rounded-2xl p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-100">Incident Distribution</h3>
          <div className="h-60 w-full relative flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#cbd5e1' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-slate-500 text-xs">No distribution data</div>
            )}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 justify-center text-[10px] font-bold text-slate-400">
            {pieData.map((entry, i) => (
              <span key={entry.name} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                <span>{entry.name}: {String(entry.value)}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Map, Heatmap & Lists Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* World map distribution (Col 1-2) */}
        <div className="glass border border-slate-800/60 rounded-2xl p-5 lg:col-span-2 space-y-4">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <MapPin size={18} className="text-purple-400" />
            <span>Geographic Attack Centers</span>
          </h3>
          {/* Leaflet Map container */}
          <div className="h-72 w-full rounded-xl overflow-hidden border border-slate-800 relative z-10">
            <MapContainer 
              center={[20.0, 0.0]} 
              zoom={1.5} 
              style={{ height: '100%', width: '100%', background: '#0b0f19' }}
              zoomControl={false}
            >
              <TileLayer
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              />
              {mapThreatLocations.map((loc) => {
                const color = loc.severity === 'critical' ? '#ef4444' : loc.severity === 'high' ? '#f97316' : '#eab308';
                return (
                  <CircleMarker 
                    key={loc.name} 
                    center={loc.coords as [number, number]} 
                    radius={Math.min(18, Math.max(6, loc.count / 15))}
                    fillColor={color}
                    color={color}
                    weight={1.5}
                    fillOpacity={0.4}
                  >
                    <Popup className="custom-leaflet-popup">
                      <div className="text-xs p-1 text-slate-900 font-sans">
                        <strong className="text-slate-950 block">{loc.name}</strong>
                        <span className="text-[10px] text-slate-600 block mt-0.5">Threat Count: {loc.count}</span>
                        <span className="text-[10px] text-slate-600 capitalize">Risk Threshold: {loc.severity}</span>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          </div>
        </div>

        {/* Severity Heatmap (Col 3) */}
        <div className="glass border border-slate-800/60 rounded-2xl p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-100">Severity Scan Heatmap</h3>
          <div className="space-y-3.5 pt-2">
            {heatmapData.map((row) => (
              <div key={row.day} className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-400 w-8">{row.day}</span>
                <div className="flex-1 grid grid-cols-3 gap-1.5">
                  <div 
                    className="h-8 rounded bg-red-500 flex items-center justify-center text-[10px] font-bold text-red-100 border border-red-500/10 transition-opacity hover:opacity-80"
                    style={{ opacity: Math.max(0.15, row.Critical / 6) }}
                    title={`Critical: ${row.Critical}`}
                  >
                    {row.Critical}
                  </div>
                  <div 
                    className="h-8 rounded bg-orange-500 flex items-center justify-center text-[10px] font-bold text-orange-100 border border-orange-500/10 transition-opacity hover:opacity-80"
                    style={{ opacity: Math.max(0.15, row.High / 10) }}
                    title={`High: ${row.High}`}
                  >
                    {row.High}
                  </div>
                  <div 
                    className="h-8 rounded bg-yellow-500 flex items-center justify-center text-[10px] font-bold text-yellow-100 border border-yellow-500/10 transition-opacity hover:opacity-80"
                    style={{ opacity: Math.max(0.15, row.Medium / 18) }}
                    title={`Medium: ${row.Medium}`}
                  >
                    {row.Medium}
                  </div>
                </div>
              </div>
            ))}
            <div className="flex justify-between text-[10px] font-bold text-slate-500 px-1 border-t border-slate-900/60 pt-3">
              <span>Low/Med</span>
              <span>High Severity</span>
              <span>Critical Incidents</span>
            </div>
          </div>
        </div>
      </div>

      {/* Dangerous indicators & feeds row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top 5 Dangerous domains (Col 1-2) */}
        <div className="glass border border-slate-800/60 rounded-2xl p-5 lg:col-span-2 space-y-4">
          <h3 className="text-base font-bold text-slate-100">Top Dangerous Indicators</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800/80 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="pb-3 w-3/5">Indicator Value</th>
                  <th className="pb-3 w-1/5">Type</th>
                  <th className="pb-3 w-1/5 text-right">Reports count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/30 text-slate-300">
                {topDanger.length > 0 ? (
                  topDanger.map((item, index) => (
                    <tr key={index} className="hover:bg-slate-800/10 transition-colors">
                      <td className="py-3 pr-4">
                        <code className="font-mono text-purple-300 select-all block truncate max-w-lg">
                          {item.value}
                        </code>
                      </td>
                      <td className="py-3">
                        <Badge label={item.type} variant="type" value={item.type} />
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-slate-200">
                        {item.count}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="py-6 text-center text-slate-500">
                      No dangerous indicators reported
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent threats short feed (Col 3) */}
        <div className="glass border border-slate-800/60 rounded-2xl p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-100">Recent Threats Feed</h3>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {recentThreats.length > 0 ? (
              recentThreats.slice(0, 5).map((threat) => (
                <div key={threat.id} className="p-3 bg-slate-900/40 border border-slate-800/40 rounded-xl hover:border-purple-500/20 transition-all duration-300 text-left">
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-mono text-xs font-bold text-slate-200 truncate block flex-1">
                      {threat.indicator_value}
                    </span>
                    <Badge label={threat.severity} variant="severity" value={threat.severity} />
                  </div>
                  <div className="flex justify-between items-center mt-2.5 text-[10px] text-slate-500 font-semibold">
                    <span>{threat.category}</span>
                    <span className="font-bold text-purple-400">{threat.confidence_score.toFixed(0)}% risk</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 py-6 text-center">No threats to display</p>
            )}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
};
