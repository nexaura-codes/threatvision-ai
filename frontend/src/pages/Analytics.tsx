import React, { useState } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { FileUpload } from '../components/shared/FileUpload';
import { Badge } from '../components/shared/Badge';
import { analyticsAPI } from '../services/api';
import { 
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, 
  Tooltip, AreaChart, Area, PieChart, Pie, Cell, Legend 
} from 'recharts';
import { 
  FileSpreadsheet, Sparkles, Printer, FileText, CheckCircle2, 
  Database, HelpCircle 
} from 'lucide-react';

export const Analytics: React.FC = () => {
  const [analyzedDataset, setAnalyzedDataset] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleFileSelect = async (file: File | null) => {
    if (!file) return;
    setLoading(true);
    setUploadProgress(20);

    const formData = new FormData();
    formData.append('file', file);

    try {
      // Simulate file upload animation for visual feedback
      const steps = [40, 70, 90];
      for (const stepVal of steps) {
        await new Promise(resolve => setTimeout(resolve, 400));
        setUploadProgress(stepVal);
      }

      const res = await analyticsAPI.uploadDataset(formData);
      setAnalyzedDataset(res);
      setUploadProgress(100);
      setLoading(false);
    } catch (err) {
      console.error(err);
      alert("Failed to analyze dataset. Ensure column formats are correct.");
      setLoading(false);
    }
  };

  const handleReset = () => {
    setAnalyzedDataset(null);
  };

  const loadSampleData = async () => {
    setLoading(true);
    setUploadProgress(50);
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      // Load static mock stats matching the backend analyzer fallback
      const mockResult = {
        id: 99,
        filename: "Sample_Cyber_Incident_Report_2026.csv",
        row_count: 350,
        analysis: {
          row_count: 350,
          sectors: { "Finance": 120, "Healthcare": 70, "Government": 55, "Tech": 55, "Energy": 50 },
          categories: { "Phishing": 140, "Malware": 88, "Ransomware": 52, "Fake Banking": 35, "Fake UPI": 35 },
          regions: { "California": 87, "Texas": 63, "New York": 52, "Washington": 42, "Florida": 35, "Other": 71 },
          financial: { total_loss_usd: 4375000, avg_loss_usd: 12500 },
          ai_insight: "CyberSentinel AI parsed 350 security incidents from 'Sample_Cyber_Incident_Report_2026.csv'. The Finance sector accounts for the largest proportion (120 incidents). The primary threat mechanism is Phishing. The total calculated financial impact is estimated at $4,375,000.00."
        }
      };
      setAnalyzedDataset(mockResult);
      setLoading(false);
    } catch (e) {
      setLoading(false);
    }
  };

  // Convert stats object to Recharts Arrays
  const getSectorData = () => {
    if (!analyzedDataset) return [];
    return Object.entries(analyzedDataset.analysis.sectors).map(([name, count]) => ({
      name,
      count,
    }));
  };

  const getCategoryData = () => {
    if (!analyzedDataset) return [];
    return Object.entries(analyzedDataset.analysis.categories).map(([name, count]) => ({
      name,
      count,
    }));
  };

  const getRegionData = () => {
    if (!analyzedDataset) return [];
    return Object.entries(analyzedDataset.analysis.regions).map(([name, count]) => ({
      name,
      count,
    }));
  };

  const COLORS = ['#a855f7', '#6366f1', '#14b8a6', '#f59e0b', '#ef4444', '#06b6d4'];

  const triggerPrint = () => {
    window.print();
  };

  return (
    <PageWrapper>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-left">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <FileSpreadsheet className="text-purple-400" />
            <span>Cyber Intelligence Analytics</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Upload enterprise datasets to run bulk threat analytics and generate AI reports</p>
        </div>
        
        {analyzedDataset && (
          <button
            onClick={triggerPrint}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Printer size={14} />
            <span>Export PDF Report</span>
          </button>
        )}
      </div>

      {/* Grid container */}
      <div className="space-y-6">
        
        {/* Upload Zone Section */}
        {!analyzedDataset && !loading && (
          <div className="glass border border-slate-800/60 rounded-3xl p-6 md:p-8 space-y-6 text-left max-w-2xl mx-auto">
            <div className="flex items-start gap-3 border-b border-slate-900/60 pb-4">
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 shrink-0">
                <Database size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-200">Incident Logs Spreadsheet Parser</h3>
                <p className="text-xs text-slate-500 mt-1">Supported headers: sector/industry, category/threat, region/location, loss/cost.</p>
              </div>
            </div>

            <FileUpload 
              accept=".csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onFileSelect={handleFileSelect}
              label="Drag & drop CSV or Excel spreadsheet here to run bulk incident mapping"
            />

            <div className="flex items-center justify-between pt-2">
              <span className="text-[10px] text-slate-500 font-semibold italic flex items-center gap-1.5">
                <HelpCircle size={12} />
                <span>No dataset? Try loading our synthetic test log</span>
              </span>
              
              <button
                onClick={loadSampleData}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow shadow-purple-500/10 transition-colors cursor-pointer"
              >
                Load demo dataset
              </button>
            </div>
          </div>
        )}

        {/* Loading Progress Monitor */}
        {loading && (
          <div className="glass border border-slate-800 rounded-3xl p-8 max-w-md mx-auto text-left space-y-4">
            <div className="flex justify-between items-center text-xs text-slate-400 font-semibold">
              <span>Running Pandas indexing engine...</span>
              <span className="font-mono">{uploadProgress}%</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-900">
              <div 
                className="h-full bg-purple-500 shadow shadow-purple-500/20 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-500 text-center italic">Reading rows, parsing regions, and computing financial metrics...</p>
          </div>
        )}

        {/* Results Analytics Panels */}
        {analyzedDataset && !loading && (
          <div className="space-y-6">
            
            {/* AI Summary Card */}
            <div className="glass border border-purple-500/20 bg-purple-950/5 rounded-3xl p-6 text-left flex items-start gap-4 shadow-inner relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/2 to-indigo-500/2 pointer-events-none" />
              <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 shrink-0">
                <Sparkles size={20} className="animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-100">CyberSentinel AI generated intelligence insight</h4>
                  <Badge label="ai analytics" variant="default" value="info" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-semibold">
                  {analyzedDataset.analysis.ai_insight}
                </p>
              </div>
            </div>

            {/* Financial Overview & general rows Count */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-left">
              <div className="glass border border-slate-800 p-5 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Rows Processed</span>
                <h3 className="text-3xl font-extrabold mt-2 font-mono text-white">{analyzedDataset.row_count}</h3>
                <span className="text-[10px] text-slate-400 mt-2 block font-medium">Unique threat vectors mapped</span>
              </div>
              <div className="glass border border-slate-800 p-5 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Estimated Financial Loss</span>
                <h3 className="text-3xl font-extrabold mt-2 font-mono text-red-400">
                  ${(analyzedDataset.analysis.financial.total_loss_usd).toLocaleString()}
                </h3>
                <span className="text-[10px] text-slate-400 mt-2 block font-medium">Estimated gross threat impact</span>
              </div>
              <div className="glass border border-slate-800 p-5 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Avg Loss / Incident</span>
                <h3 className="text-3xl font-extrabold mt-2 font-mono text-slate-200">
                  ${(analyzedDataset.analysis.financial.avg_loss_usd).toLocaleString()}
                </h3>
                <span className="text-[10px] text-slate-400 mt-2 block font-medium">Averaged incident vector cost</span>
              </div>
            </div>

            {/* CHARTS GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Sector chart (Horizontal Bar) */}
              <div className="glass border border-slate-800 rounded-2xl p-5 text-left space-y-4">
                <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Incidents Mapped by Industry Sector</h4>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={getSectorData()} layout="vertical" margin={{ left: 20, right: 20, top: 0, bottom: 0 }}>
                      <XAxis type="number" stroke="#475569" fontSize={9} />
                      <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                      <Bar dataKey="count" fill="#a855f7" radius={[0, 4, 4, 0]} barSize={12} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Attack types chart (Pie) */}
              <div className="glass border border-slate-800 rounded-2xl p-5 text-left space-y-4">
                <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Attack Vector Distribution</h4>
                <div className="h-56 w-full flex items-center justify-center relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={getCategoryData()}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="count"
                      >
                        {getCategoryData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 justify-center text-[10px] font-bold text-slate-400">
                  {getCategoryData().map((entry, i) => (
                    <span key={entry.name} className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                      <span>{entry.name}: {String(entry.count)}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Region Bar Chart */}
              <div className="glass border border-slate-800 rounded-2xl p-5 text-left space-y-4 lg:col-span-2">
                <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Geographic Victim Distribution</h4>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={getRegionData()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#475569" fontSize={9} tickLine={false} />
                      <YAxis stroke="#475569" fontSize={9} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                      <Bar dataKey="count" fill="#14b8a6" radius={[4, 4, 0, 0]} barSize={30} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Back action */}
            <div className="flex justify-end pt-4">
              <button
                onClick={handleReset}
                className="px-5 py-2.5 text-xs font-bold rounded-xl border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Upload another dataset
              </button>
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};
