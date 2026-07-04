import React, { useState } from 'react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { Badge } from '../components/shared/Badge';
import { SearchBar } from '../components/shared/SearchBar';
import { 
  BookOpen, Eye, Clock, Phone, AlertCircle, 
  ShieldCheck, HelpCircle, FileText 
} from 'lucide-react';

export const KnowledgeCenter: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = ['All', 'Awareness', 'Prevention', 'Cyber Laws', 'Security Tips'];

  const articles = [
    {
      id: 1,
      title: 'Identifying Phishing Red Flags and Rogue Links',
      category: 'Awareness',
      excerpt: 'Learn the primary linguistic cues, brand impersonation signs, and lexical features of deceptive URLs.',
      readTime: '4 min read',
      views: 340,
      icon: HelpCircle
    },
    {
      id: 2,
      title: 'Active Network Hardening and Proxy Blocklists',
      category: 'Prevention',
      excerpt: 'A comprehensive checklist to configure DNS filtering servers and prevent rogue domains access.',
      readTime: '6 min read',
      views: 290,
      icon: ShieldCheck
    },
    {
      id: 3,
      title: 'Indian IT Act and Digital Security Legal Norms',
      category: 'Cyber Laws',
      excerpt: 'Summary of digital laws, hacking definitions, reporting mandates, and legal resources for victims.',
      readTime: '8 min read',
      views: 410,
      icon: FileText
    },
    {
      id: 4,
      title: 'Securing Personal Financial Nodes and UPI Scans',
      category: 'Security Tips',
      excerpt: 'Tips to prevent merchants QR hijackings, UPI redirects, and HDFC fake portal lookalikes.',
      readTime: '3 min read',
      views: 520,
      icon: ShieldCheck
    },
    {
      id: 5,
      title: 'Emergency Response for Lock Ransomware Infections',
      category: 'Prevention',
      excerpt: 'Initial isolation measures to restrict Mirai botnets spreading and lock file containment.',
      readTime: '5 min read',
      views: 180,
      icon: AlertCircle
    }
  ];

  const quickTips = [
    "Always check the URL protocol: authentic banking nodes always use SSL/TLS.",
    "Do not scan arbitrary merchant QR codes claiming cashback prizes.",
    "Bcrypt with at least cost factor 12 should secure all terminal credentials.",
    "Regularly backup host logs to offline immutable storage."
  ];

  const filteredArticles = articles.filter(art => {
    const matchesCategory = activeCategory === 'All' || art.category === activeCategory;
    const matchesSearch = art.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          art.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <PageWrapper>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-left">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <BookOpen className="text-purple-400" />
            <span>Cybersecurity Knowledge Center</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Access educational resources, legal IT norms, prevention checklists, and security articles</p>
        </div>
      </div>

      {/* Grid: main contents vs emergency details */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Left main directory (Col 1-3) */}
        <section className="lg:col-span-3 space-y-6 text-left">
          
          {/* Search bar & filter row */}
          <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
            <div className="w-full md:max-w-md">
              <SearchBar 
                onSearch={(v) => setSearchQuery(v)}
                placeholder="Search educational articles..."
                debounceTime={300}
              />
            </div>
            
            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 whitespace-nowrap cursor-pointer
                    ${activeCategory === cat 
                      ? 'bg-purple-600 border border-purple-500 text-white shadow shadow-purple-500/10' 
                      : 'border border-slate-800 bg-slate-900/40 text-slate-400 hover:text-slate-200'}
                  `}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Article grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredArticles.map((art) => {
              const ArtIcon = art.icon;
              return (
                <div key={art.id} className="glass border border-slate-800/60 hover:border-purple-500/20 rounded-2xl p-5 hover:translate-y-[-1px] transition-all duration-300 shadow-lg flex flex-col justify-between h-52">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 shrink-0">
                        <ArtIcon size={16} />
                      </div>
                      <Badge label={art.category} variant="default" value="info" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-100 leading-snug line-clamp-2">{art.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{art.excerpt}</p>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold border-t border-slate-900/60 pt-3">
                    <span className="flex items-center gap-1">
                      <Clock size={11} />
                      <span>{art.readTime}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye size={11} />
                      <span>{art.views} views</span>
                    </span>
                  </div>
                </div>
              );
            })}
            
            {filteredArticles.length === 0 && (
              <div className="glass border border-slate-850 p-12 text-center rounded-2xl col-span-2">
                <p className="text-xs text-slate-500">No security articles found matching the current search parameters.</p>
              </div>
            )}
          </div>
        </section>

        {/* Right sidebar details (Col 4) */}
        <aside className="space-y-6 text-left lg:sticky lg:top-20 z-10">
          
          {/* Emergency contacts card */}
          <div className="p-5 rounded-2xl border border-red-500/20 bg-red-500/5 space-y-4">
            <h3 className="text-sm font-extrabold text-red-400 flex items-center gap-2">
              <Phone size={16} />
              <span>Incident Response</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-semibold">
              Report active bank fraud or cyber heist to the Indian National Cyber Crime Helpline immediately:
            </p>
            <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider">Helpline Number</span>
              <a href="tel:1930" className="text-2xl font-extrabold text-red-100 font-mono tracking-wider mt-1 block hover:underline">
                1930
              </a>
            </div>
            <p className="text-[10px] text-slate-500">
              National portal: <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer" className="text-red-400 underline">cybercrime.gov.in</a>
            </p>
          </div>

          {/* Quick tips card */}
          <div className="glass border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200">Weekly Security directives</h3>
            <div className="space-y-3">
              {quickTips.map((tip, i) => (
                <div key={i} className="flex gap-2.5 items-start text-xs leading-normal">
                  <span className="font-bold text-purple-400 shrink-0 mt-0.5">•</span>
                  <p className="text-slate-400">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </PageWrapper>
  );
};
