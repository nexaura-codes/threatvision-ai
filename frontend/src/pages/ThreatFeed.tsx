import React, { useEffect } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { ThreatCard } from '../components/shared/ThreatCard';
import { SearchBar } from '../components/shared/SearchBar';
import { LoadingSpinner } from '../components/shared/LoadingSpinner';
import { useThreatStore } from '../store/threatStore';
import { ShieldCheck, Filter, RefreshCcw } from 'lucide-react';

export const ThreatFeed: React.FC = () => {
  const { threats, loading, filters, setFilters, fetchThreats } = useThreatStore();

  useEffect(() => {
    fetchThreats();
  }, [fetchThreats]);

  const handleSearch = (val: string) => {
    setFilters({ search: val });
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ [key]: value });
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      type: '',
      category: '',
      severity: '',
      search: '',
    });
  };

  return (
    <PageWrapper>
      {/* Top Banner Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-left">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <ShieldCheck className="text-purple-400" />
            <span>Cyber Threat Database</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Browse, filter, and inspect community-verified threat intelligence records</p>
        </div>
      </div>

      {/* Grid containing Filters Sidebar & Threat Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Left Sidebar Filters (Col 1) */}
        <aside className="glass border border-slate-800/60 rounded-2xl p-5 space-y-5 text-left lg:sticky lg:top-20 z-10">
          <div className="flex justify-between items-center border-b border-slate-900/60 pb-3">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Filter size={16} className="text-purple-400" />
              <span>Query Filters</span>
            </h3>
            <button
              onClick={clearFilters}
              className="text-[10px] text-purple-400 hover:text-purple-300 font-bold uppercase tracking-wider flex items-center gap-1 transition-colors"
            >
              <RefreshCcw size={10} />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-4 text-xs">
            {/* Filter by Type */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Indicator Type</label>
              <select
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-slate-300"
              >
                <option value="">All Types</option>
                <option value="url">URL</option>
                <option value="domain">Domain</option>
                <option value="ip">IP Address</option>
                <option value="file_hash">File Hash</option>
                <option value="email">Email</option>
                <option value="apk">APK</option>
                <option value="qr">QR Code</option>
              </select>
            </div>

            {/* Filter by Severity */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Severity Index</label>
              <select
                value={filters.severity}
                onChange={(e) => handleFilterChange('severity', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-slate-300"
              >
                <option value="">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
                <option value="info">Info</option>
              </select>
            </div>

            {/* Filter by Status */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Verdict Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-slate-300"
              >
                <option value="">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="verifying">Verifying</option>
                <option value="verified_malicious">Verified Malicious</option>
                <option value="suspicious">Suspicious</option>
                <option value="safe">Safe</option>
                <option value="false_positive">False Positive</option>
              </select>
            </div>

            {/* Filter by Category */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Classification Category</label>
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-slate-300"
              >
                <option value="">All Categories</option>
                <option value="Phishing">Phishing</option>
                <option value="Malware">Malware</option>
                <option value="Ransomware">Ransomware</option>
                <option value="Scam">Scam</option>
                <option value="Fake Banking">Fake Banking</option>
                <option value="Fake UPI">Fake UPI</option>
                <option value="Botnet">Botnet</option>
                <option value="Spam">Spam</option>
              </select>
            </div>
          </div>
        </aside>

        {/* Main Search and Feed Listing (Col 2-4) */}
        <section className="lg:col-span-3 space-y-5">
          {/* Search bar row */}
          <div className="flex gap-4">
            <SearchBar onSearch={handleSearch} initialValue={filters.search} />
          </div>

          {/* Cards listing */}
          {loading ? (
            <LoadingSpinner message="Querying scanning nodes..." />
          ) : threats.length === 0 ? (
            <div className="glass border border-slate-850 p-12 text-center rounded-2xl">
              <p className="text-sm font-semibold text-slate-400">No threat indicators found matching current filters.</p>
              <button 
                onClick={clearFilters}
                className="mt-4 px-4 py-2 text-xs font-semibold rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow shadow-purple-500/10 transition-all cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {threats.map((report) => (
                <ThreatCard key={report.id} report={report} />
              ))}
            </div>
          )}
        </section>
      </div>
    </PageWrapper>
  );
};
