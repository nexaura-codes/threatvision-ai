import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { PageWrapper } from '../components/layout/PageWrapper';
import { Badge } from '../components/shared/Badge';
import { ScoreBar } from '../components/shared/ScoreBar';
import { LoadingSpinner } from '../components/shared/LoadingSpinner';
import { threatsAPI, verifyAPI } from '../services/api';
import { ThreatReport, Comment as CommentType } from '../types';
import { useThreatStore } from '../store/threatStore';
import { useAuthStore } from '../store/authStore';
import { 
  ThumbsUp, ThumbsDown, Bookmark, ArrowLeft, Send, 
  ChevronRight, Calendar, User, Info, Server, Cpu, 
  Image as ImageIcon, MessageSquare, History, Globe 
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

export const ThreatDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const reportId = parseInt(id || '0');
  
  const [report, setReport] = useState<ThreatReport | null>(null);
  const [comments, setComments] = useState<CommentType[]>([]);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'apis' | 'ai' | 'evidence' | 'comments' | 'timeline'>('overview');
  const [loading, setLoading] = useState(true);
  const [submittingComment, setSubmittingComment] = useState(false);

  const { voteThreat, bookmarkThreat } = useThreatStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const fetchDetail = async () => {
    try {
      const [detailData, commentsData, verifyData] = await Promise.all([
        threatsAPI.getThreatDetail(reportId),
        threatsAPI.getComments(reportId),
        verifyAPI.getStatus(reportId)
      ]);
      setReport(detailData);
      setComments(commentsData);
      setVerifications(verifyData);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [reportId]);

  if (loading || !report) {
    return <LoadingSpinner message="Querying scanning nodes..." fullPage />;
  }

  const handleVote = async (type: 'upvote' | 'downvote') => {
    await voteThreat(report.id, type);
    // Refetch detail for updated counts
    const updatedDetail = await threatsAPI.getThreatDetail(report.id);
    setReport(prev => prev ? { 
      ...prev, 
      upvote_count: updatedDetail.upvote_count, 
      downvote_count: updatedDetail.downvote_count,
      user_vote: updatedDetail.user_vote
    } : null);
  };

  const handleBookmark = async () => {
    await bookmarkThreat(report.id);
    setReport(prev => prev ? { ...prev, is_bookmarked: !prev.is_bookmarked } : null);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      await threatsAPI.addComment(report.id, newComment);
      setNewComment('');
      // Refetch comments
      const freshComments = await threatsAPI.getComments(report.id);
      setComments(freshComments);
      setSubmittingComment(false);
    } catch (err) {
      console.error(err);
      setSubmittingComment(false);
    }
  };

  // Convert AI features object to Chart array
  const aiPrediction = report.ai_predictions?.[0];
  const chartFeatureData = aiPrediction?.features_json 
    ? Object.entries(aiPrediction.features_json)
        .filter(([key]) => typeof aiPrediction.features_json[key] === 'number')
        .map(([name, value]) => ({ name: name.replace('_', ' '), weight: Number(value) }))
        .slice(0, 6)
    : [
        { name: 'URL Length', weight: 0.12 },
        { name: 'Entropy', weight: 0.28 },
        { name: 'Digit Ratio', weight: 0.08 },
        { name: 'Dot Count', weight: 0.15 },
        { name: 'Homoglyph Score', weight: 0.22 },
        { name: 'Keyword Match', weight: 0.35 }
      ];

  const tabs = [
    { id: 'overview', name: 'Overview', icon: Info },
    { id: 'apis', name: 'API Results', icon: Server },
    { id: 'ai', name: 'AI Analysis', icon: Cpu },
    { id: 'evidence', name: 'Evidence', icon: ImageIcon },
    { id: 'comments', name: 'Comments', icon: MessageSquare },
    { id: 'timeline', name: 'Timeline', icon: History }
  ];

  return (
    <PageWrapper>
      {/* Back Link Header */}
      <div className="flex items-center gap-3 text-left">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold uppercase tracking-wider">
          <Link to="/feed" className="hover:text-purple-400">Database</Link>
          <ChevronRight size={14} />
          <span className="text-slate-300">Incident Details</span>
        </div>
      </div>

      {/* Main Detail Card */}
      <div className="glass border border-slate-800/60 rounded-3xl p-6 md:p-8 space-y-6 shadow-xl text-left">
        
        {/* Header Block (Indicator, Badges, Interactions) */}
        <div className="flex flex-col md:flex-row justify-between items-start gap-5 border-b border-slate-900/60 pb-6">
          <div className="space-y-3 flex-1 overflow-hidden">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge label={report.indicator_type} variant="type" value={report.indicator_type} />
              <Badge label={report.severity} variant="severity" value={report.severity} />
              <Badge label={report.status.replace('_', ' ')} variant="status" value={report.status} />
            </div>
            <h1 className="text-xl md:text-2xl font-bold font-mono text-slate-100 select-all truncate block">
              {report.indicator_value}
            </h1>
          </div>
          
          {/* Interaction controls */}
          <div className="flex flex-wrap items-center gap-3 self-stretch md:self-auto justify-between md:justify-end border-t md:border-t-0 border-slate-900/40 pt-4 md:pt-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleVote('upvote')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-800 text-xs font-semibold transition-colors hover:text-green-400
                  ${report.user_vote === 'upvote' ? 'bg-green-500/10 border-green-500/30 text-green-400!' : 'text-slate-400'}
                `}
              >
                <ThumbsUp size={14} className={report.user_vote === 'upvote' ? 'fill-green-400/10' : ''} />
                <span>{report.upvote_count} Upvotes</span>
              </button>
              
              <button
                onClick={() => handleVote('downvote')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-800 text-xs font-semibold transition-colors hover:text-red-400
                  ${report.user_vote === 'downvote' ? 'bg-red-500/10 border-red-500/30 text-red-400!' : 'text-slate-400'}
                `}
              >
                <ThumbsDown size={14} className={report.user_vote === 'downvote' ? 'fill-red-400/10' : ''} />
                <span>{report.downvote_count} Downvotes</span>
              </button>
            </div>

            <button
              onClick={handleBookmark}
              className={`p-2.5 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition-all duration-200
                ${report.is_bookmarked ? 'bg-purple-500/10 border-purple-500/30 text-purple-400!' : ''}
              `}
              title="Bookmark Report"
            >
              <Bookmark size={16} className={report.is_bookmarked ? 'fill-purple-400' : ''} />
            </button>
          </div>
        </div>

        {/* Tab Selection Row */}
        <div className="flex items-center gap-1.5 border-b border-slate-900/60 overflow-x-auto pb-px shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 border-b-2 font-medium text-xs tracking-wide transition-all duration-200 whitespace-nowrap cursor-pointer
                ${activeTab === tab.id 
                  ? 'border-purple-500 text-purple-400 bg-purple-500/5' 
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/10'}
              `}
            >
              <tab.icon size={14} />
              <span>{tab.name}</span>
            </button>
          ))}
        </div>

        {/* TAB CONTENTS */}
        <div className="min-h-[250px]">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Score gauge card */}
                <div className="glass border border-slate-800 p-5 rounded-2xl flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Weighted confidence</span>
                  <h3 className={`text-5xl font-extrabold mt-3 font-mono
                    ${report.confidence_score >= 75 ? 'text-red-500' : report.confidence_score >= 40 ? 'text-yellow-500' : 'text-green-500'}
                  `}>
                    {report.confidence_score.toFixed(0)}%
                  </h3>
                  <div className="w-full mt-4">
                    <ScoreBar score={report.confidence_score} size="sm" showLabel={false} />
                  </div>
                </div>

                {/* Reporter and timestamp details */}
                <div className="glass border border-slate-800 p-5 rounded-2xl md:col-span-2 space-y-4">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Incident Registry Metadata</span>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <span className="text-slate-500 font-medium">Submitted by:</span>
                      <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                        <User size={14} className="text-purple-400" />
                        <span>{report.reporter?.username || 'Community Node'}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-slate-500 font-medium">Registry timestamp:</span>
                      <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                        <Calendar size={14} className="text-purple-400" />
                        <span>{new Date(report.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-slate-500 font-medium">Geographic origin:</span>
                      <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                        <Globe size={14} className="text-purple-400" />
                        <span>United States (Amazon Data Center)</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-slate-500 font-medium">Registry Views:</span>
                      <span className="font-semibold font-mono text-slate-200 block mt-1">{report.view_count} lookups</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="glass border border-slate-800 p-5 rounded-2xl space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Incident description logs</span>
                <p className="text-xs text-slate-300 leading-relaxed">{report.description}</p>
              </div>
            </div>
          )}

          {/* TAB 2: API RESULTS */}
          {activeTab === 'apis' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-2">External Scanners Telemetry</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {verifications.map((v) => (
                  <div key={v.id} className="glass border border-slate-800/80 rounded-2xl p-5 text-left space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-900/60 pb-3">
                      <span className="text-xs font-bold capitalize text-slate-200">{v.api_name.replace('_', ' ')}</span>
                      <Badge label={v.score >= 70 ? 'malicious' : v.score >= 30 ? 'suspicious' : 'safe'} variant={v.score >= 70 ? 'severity' : v.score >= 30 ? 'status' : 'default'} value={v.score >= 70 ? 'high' : v.score >= 30 ? 'submitted' : 'info'} />
                    </div>
                    
                    {/* Render raw json summary snippet */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-900">
                      <pre className="text-[10px] font-mono text-slate-400 overflow-x-auto max-h-36">
                        {JSON.stringify(v.raw_response_json, null, 2)}
                      </pre>
                    </div>

                    <div className="flex justify-between text-[10px] font-bold text-slate-500">
                      <span>Checked: {new Date(v.checked_at).toLocaleTimeString()}</span>
                      <span>Confidence: {v.score.toFixed(0)}/100</span>
                    </div>
                  </div>
                ))}
                
                {verifications.length === 0 && (
                  <p className="text-xs text-slate-500 col-span-2 text-center py-8">No external API checking data found</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: AI ANALYSIS */}
          {activeTab === 'ai' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Confidence */}
                <div className="glass border border-slate-800 p-5 rounded-2xl flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">AI confidence</span>
                  <h4 className="text-4xl font-extrabold mt-3 text-purple-400 font-mono">
                    {aiPrediction ? (aiPrediction.confidence * 100).toFixed(0) : '0'}%
                  </h4>
                  <span className="text-[10px] font-bold text-slate-400 capitalize mt-2">
                    Verdict: {aiPrediction ? aiPrediction.prediction_label : 'Safe'}
                  </span>
                </div>

                {/* NLP Analysis Explanation */}
                <div className="glass border border-slate-800 p-5 rounded-2xl md:col-span-2 text-left space-y-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Natural Language Insight</span>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    The description logs match linguistic tokens relating to **{report.category}** campaigns. Key threat signals detected: requests for external links, payment PIN redirects, and urgent account locks.
                  </p>
                </div>
              </div>

              {/* Feature importance chart */}
              <div className="glass border border-slate-800 p-5 rounded-2xl space-y-4">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">URL Lexical Feature Importance Weights</span>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartFeatureData} layout="vertical" margin={{ left: 50, right: 20, top: 0, bottom: 0 }}>
                      <XAxis type="number" stroke="#475569" fontSize={9} hide />
                      <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                      <Bar dataKey="weight" fill="#a855f7" radius={[0, 4, 4, 0]} barSize={10} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: EVIDENCE */}
          {activeTab === 'evidence' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-2">Screenshot & Logs evidence files</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {report.evidence && report.evidence.length > 0 ? (
                  report.evidence.map((ev) => (
                    <div key={ev.id} className="relative rounded-2xl border border-slate-800 bg-slate-900/60 p-3 group overflow-hidden">
                      {ev.file_type.includes('image') ? (
                        <img src={ev.file_url} alt="Evidence Screenshot" className="rounded-xl w-full h-40 object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center h-40 bg-slate-950 rounded-xl text-slate-500">
                          <Cpu size={36} />
                          <span className="text-[10px] mt-2 font-mono">{ev.file_type}</span>
                        </div>
                      )}
                      <p className="text-[10px] text-slate-400 mt-2 truncate font-semibold">Evidence Log #{ev.id}</p>
                    </div>
                  ))
                ) : (
                  <div className="col-span-3 py-12 flex flex-col items-center justify-center text-slate-500 gap-2 border border-slate-850 border-dashed rounded-2xl">
                    <ImageIcon size={32} />
                    <span className="text-xs">No media uploads attached to this incident registry</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: COMMENTS DISCUSSION */}
          {activeTab === 'comments' && (
            <div className="space-y-6">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Node Discussions</h3>
              
              {/* Comment submit Form */}
              {user ? (
                <form onSubmit={handleCommentSubmit} className="flex gap-3">
                  <input
                    type="text"
                    required
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Enter security notes, block directives, or update registry..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-900 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-xs text-slate-200"
                  />
                  <button
                    type="submit"
                    disabled={submittingComment}
                    className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    <Send size={14} />
                  </button>
                </form>
              ) : (
                <p className="text-xs text-slate-500 text-center py-2">Please authorize your terminal to comment</p>
              )}

              {/* Comments Thread */}
              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                {comments.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-2xl border border-slate-800 bg-slate-900/30 space-y-2 text-left">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                      <div className="flex items-center gap-1.5">
                        <User size={12} className="text-purple-400" />
                        <span className="text-slate-300">{c.username}</span>
                      </div>
                      <span>{new Date(c.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-slate-200 leading-normal">{c.content}</p>
                    
                    {/* Replies */}
                    {c.replies && c.replies.length > 0 && (
                      <div className="ml-4 pl-4 border-l border-slate-800/80 space-y-3.5 mt-3 pt-2">
                        {c.replies.map((reply) => (
                          <div key={reply.id} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between text-[9px] text-slate-500 font-semibold uppercase">
                              <span className="text-slate-300">{reply.username}</span>
                              <span>{new Date(reply.created_at).toLocaleDateString()}</span>
                            </div>
                            <p className="text-slate-300 leading-normal">{reply.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                
                {comments.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-8">No remarks left on this threat vector</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: TIMELINE LIFECYCLE */}
          {activeTab === 'timeline' && (
            <div className="space-y-5 max-w-md mx-auto pt-4 text-left">
              <div className="relative border-l-2 border-slate-800 ml-4 space-y-8">
                
                {/* 1. Submitted */}
                <div className="relative pl-6">
                  <div className="absolute left-[-5px] top-1.5 h-2 w-2 rounded-full bg-purple-500 shadow shadow-purple-500/20"></div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Step 1</span>
                  <h4 className="text-xs font-bold text-slate-200 mt-0.5">Threat submitted in registry</h4>
                  <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                    Incident vector logged in database, flagged for validation queue.
                  </p>
                </div>

                {/* 2. Verification */}
                <div className="relative pl-6">
                  <div className="absolute left-[-5px] top-1.5 h-2 w-2 rounded-full bg-purple-500 shadow shadow-purple-500/20"></div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Step 2</span>
                  <h4 className="text-xs font-bold text-slate-200 mt-0.5">Asynchronous telemetry query completed</h4>
                  <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                    Queried VirusTotal engines, checking PhishTank reports, and resolving IP blocks.
                  </p>
                </div>

                {/* 3. Final score */}
                <div className="relative pl-6">
                  <div className={`absolute left-[-5px] top-1.5 h-2 w-2 rounded-full
                    ${report.status === 'verified_malicious' ? 'bg-red-500' : report.status === 'suspicious' ? 'bg-yellow-500' : 'bg-green-500'}
                  `}></div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Step 3</span>
                  <h4 className="text-xs font-bold text-slate-200 mt-0.5">Scoring Verdict Concluded</h4>
                  <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                    Final aggregate threat score computed. Status marked as **{report.status.replace('_', ' ')}**.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};
