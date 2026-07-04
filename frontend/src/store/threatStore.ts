import { create } from 'zustand';
import { ThreatReport } from '../types';
import { threatsAPI } from '../services/api';

interface ThreatState {
  threats: ThreatReport[];
  loading: boolean;
  filters: any;
  setFilters: (filters: any) => void;
  fetchThreats: () => Promise<void>;
  reportThreat: (data: any) => Promise<any>;
  voteThreat: (id: number, voteType: 'upvote' | 'downvote') => Promise<void>;
  bookmarkThreat: (id: number) => Promise<void>;
}

export const useThreatStore = create<ThreatState>((set, get) => ({
  threats: [],
  loading: false,
  filters: {
    status: '',
    type: '',
    category: '',
    severity: '',
    search: '',
  },

  setFilters: (newFilters) => {
    set((state) => ({ filters: { ...state.filters, ...newFilters } }));
    get().fetchThreats(); // Automatically refetch on filter change
  },

  fetchThreats: async () => {
    set({ loading: true });
    try {
      const activeFilters = { ...get().filters };
      // Delete empty filter fields
      Object.keys(activeFilters).forEach((key) => {
        if (activeFilters[key] === '') {
          delete activeFilters[key];
        }
      });
      const data = await threatsAPI.getThreats(activeFilters);
      set({ threats: data, loading: false });
    } catch (err) {
      set({ loading: false });
    }
  },

  reportThreat: async (reportData) => {
    set({ loading: true });
    try {
      const res = await threatsAPI.reportThreat(reportData);
      set({ loading: false });
      return res;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  voteThreat: async (id, voteType) => {
    try {
      await threatsAPI.voteThreat(id, voteType);
      
      // Update local state for immediate feedback
      set((state) => ({
        threats: state.threats.map((t) => {
          if (t.id !== id) return t;
          
          let upDelta = 0;
          let downDelta = 0;
          let newVote: 'upvote' | 'downvote' | null = voteType;
          
          if (t.user_vote === voteType) {
            // Unvote
            newVote = null;
            if (voteType === 'upvote') upDelta = -1;
            else downDelta = -1;
          } else {
            // Vote or toggle
            if (voteType === 'upvote') {
              upDelta = 1;
              if (t.user_vote === 'downvote') downDelta = -1;
            } else {
              downDelta = 1;
              if (t.user_vote === 'upvote') upDelta = -1;
            }
          }
          
          return {
            ...t,
            user_vote: newVote,
            upvote_count: t.upvote_count + upDelta,
            downvote_count: t.downvote_count + downDelta,
          };
        }),
      }));
    } catch (err) {
      console.error("Failed to vote threat", err);
    }
  },

  bookmarkThreat: async (id) => {
    try {
      const res = await threatsAPI.bookmarkThreat(id);
      set((state) => ({
        threats: state.threats.map((t) =>
          t.id === id ? { ...t, is_bookmarked: res.bookmarked } : t
        ),
      }));
    } catch (err) {
      console.error("Failed to bookmark threat", err);
    }
  },
}));
