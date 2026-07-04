import React from 'react';
import { Link } from 'react-router-dom';
import { ThreatReport } from '../../types';
import { Badge } from './Badge';
import { ScoreBar } from './ScoreBar';
import { useThreatStore } from '../../store/threatStore';
import { 
  ThumbsUp, ThumbsDown, Bookmark, Flag, 
  MessageSquare, Calendar, Eye, Copy, Check 
} from 'lucide-react';
import { useState } from 'react';

interface ThreatCardProps {
  report: ThreatReport;
}

export const ThreatCard: React.FC<ThreatCardProps> = ({ report }) => {
  const { voteThreat, bookmarkThreat } = useThreatStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(report.indicator_value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleVote = (e: React.MouseEvent, type: 'upvote' | 'downvote') => {
    e.preventDefault();
    e.stopPropagation();
    voteThreat(report.id, type);
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    bookmarkThreat(report.id);
  };

  return (
    <div className="glass border border-slate-800/60 hover:border-purple-500/20 rounded-2xl p-5 hover:translate-y-[-1px] transition-all duration-300 shadow-lg relative group">
      {/* Glow highlight */}
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-500/0 to-purple-500/0 group-hover:from-purple-500/2 group-hover:to-indigo-500/2 rounded-2xl pointer-events-none" />

      {/* Card Header (Meta information badges) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/60 pb-3">
        <div className="flex items-center gap-1.5">
          <Badge label={report.indicator_type} variant="type" value={report.indicator_type} />
          <Badge label={report.severity} variant="severity" value={report.severity} />
          <Badge label={report.status.replace('_', ' ')} variant="status" value={report.status} />
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleBookmark}
            className={`p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white transition-all duration-200
              ${report.is_bookmarked ? 'bg-purple-500/10 border-purple-500/30 text-purple-400!' : ''}
            `}
            title="Bookmark Report"
          >
            <Bookmark size={14} className={report.is_bookmarked ? 'fill-purple-400' : ''} />
          </button>
        </div>
      </div>

      {/* Card Body (Indicator & Details) */}
      <Link to={`/threat/${report.id}`} className="block mt-4 text-left space-y-3">
        <div className="flex items-center justify-between gap-3 bg-slate-900/40 border border-slate-900 p-2.5 rounded-xl">
          <code className="text-xs font-mono font-bold text-slate-200 select-all truncate block flex-1">
            {report.indicator_value}
          </code>
          <button 
            onClick={handleCopy}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors shrink-0"
            title="Copy Indicator"
          >
            {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
          </button>
        </div>

        <div>
          <span className="text-[10px] uppercase font-bold text-purple-400 tracking-wider">Classification</span>
          <p className="text-sm font-semibold text-slate-200 leading-tight mt-0.5">{report.category}</p>
        </div>

        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
          {report.description}
        </p>

        {/* Score Bar component */}
        <div className="pt-2 border-t border-slate-900/60">
          <ScoreBar score={report.confidence_score} size="sm" />
        </div>
      </Link>

      {/* Card Footer (Interaction counts & voter details) */}
      <div className="flex items-center justify-between gap-4 mt-4 pt-3 border-t border-slate-900/60 text-slate-500">
        <div className="flex items-center gap-4">
          {/* Upvote Button */}
          <button
            onClick={(e) => handleVote(e, 'upvote')}
            className={`flex items-center gap-1 text-xs transition-colors hover:text-green-400
              ${report.user_vote === 'upvote' ? 'text-green-400 font-bold' : ''}
            `}
          >
            <ThumbsUp size={13} className={report.user_vote === 'upvote' ? 'fill-green-400/10' : ''} />
            <span>{report.upvote_count}</span>
          </button>

          {/* Downvote Button */}
          <button
            onClick={(e) => handleVote(e, 'downvote')}
            className={`flex items-center gap-1 text-xs transition-colors hover:text-red-400
              ${report.user_vote === 'downvote' ? 'text-red-400 font-bold' : ''}
            `}
          >
            <ThumbsDown size={13} className={report.user_vote === 'downvote' ? 'fill-red-400/10' : ''} />
            <span>{report.downvote_count}</span>
          </button>

          <Link to={`/threat/${report.id}`} className="flex items-center gap-1 text-xs hover:text-slate-300">
            <MessageSquare size={13} />
            <span>Details</span>
          </Link>
        </div>

        {/* Timestamp */}
        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 shrink-0 font-medium">
          <Calendar size={11} />
          <span>{new Date(report.created_at).toLocaleDateString()}</span>
        </div>
      </div>
    </div>
  );
};
