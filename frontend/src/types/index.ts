export interface User {
  id: number;
  username: string;
  email: string;
  role: 'guest' | 'community_member' | 'researcher' | 'moderator' | 'admin';
  reputation_score: number;
  is_verified: boolean;
  is_active: boolean;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface ApiVerification {
  id: number;
  report_id: number;
  api_name: string;
  raw_response_json: any;
  malicious_count: number;
  total_engines: number;
  score: number;
  checked_at: string;
}

export interface AiPrediction {
  id: number;
  report_id: number;
  model_name: string;
  prediction_label: string;
  confidence: number;
  features_json?: any;
  computed_at: string;
}

export interface ThreatScore {
  id: number;
  report_id: number;
  virustotal_score: number;
  google_sb_score: number;
  urlhaus_score: number;
  abuseipdb_score: number;
  phishtank_score: number;
  otx_score: number;
  talos_score: number;
  ai_score: number;
  final_score: number;
  calculated_at: string;
}

export interface ThreatEvidence {
  id: number;
  report_id: number;
  file_url: string;
  file_type: string;
  metadata_json?: any;
  uploaded_at: string;
}

export interface ThreatReport {
  id: number;
  reporter_id: number;
  indicator_value: string;
  indicator_type: 'url' | 'domain' | 'ip' | 'file_hash' | 'email' | 'apk' | 'qr';
  description: string;
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  status: 'submitted' | 'verifying' | 'verified_malicious' | 'suspicious' | 'safe' | 'false_positive' | 'duplicate' | 'archived';
  confidence_score: number;
  view_count: number;
  created_at: string;
  updated_at: string;
  reporter?: User;
  evidence?: ThreatEvidence[];
  api_verifications?: ApiVerification[];
  ai_predictions?: AiPrediction[];
  scores?: ThreatScore;
  upvote_count: number;
  downvote_count: number;
  user_vote?: 'upvote' | 'downvote' | null;
  is_bookmarked?: boolean;
}

export interface Comment {
  id: number;
  user_id: number;
  username: string;
  report_id: number;
  content: string;
  parent_id?: number;
  created_at: string;
  replies: Comment[];
}

export interface Notification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  link?: string;
  created_at: string;
}

export interface AuditLog {
  id: number;
  user_id?: number;
  username?: string;
  action: string;
  entity_type: string;
  entity_id?: number;
  old_value_json?: any;
  new_value_json?: any;
  ip_address?: string;
  timestamp: string;
}

export interface CrimeDataset {
  id: number;
  uploader_id: number;
  filename: string;
  file_url: string;
  row_count: number;
  analysis_json: {
    row_count: number;
    sectors: Record<string, number>;
    categories: Record<string, number>;
    regions: Record<string, number>;
    financial: { total_loss_usd: number; avg_loss_usd: number };
    ai_insight: string;
  };
  uploaded_at: string;
}
