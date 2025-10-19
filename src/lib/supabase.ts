import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Job = {
  id: string;
  employer_id: string;
  title: string;
  company_name: string;
  description: string;
  job_type: string;
  pay_rate: string;
  location: string;
  full_address: string | null;
  latitude: number | null;
  longitude: number | null;
  contact_email: string | null;
  contact_link: string | null;
  is_boosted: boolean;
  boost_expires_at: string | null;
  is_approved: boolean;
  created_at: string;
  updated_at: string;
  positions_available: number;
  positions_filled: number;
  deadline: string | null;
  skill_tags: string[];
  view_count: number;
  application_count: number;
  address: string | null;
  expires_at: string | null;
  boost_tier: string | null;
};

export type Employer = {
  id: string;
  email: string;
  company_name: string;
  contact_phone: string | null;
  created_at: string;
  updated_at: string;
  logo_url: string | null;
  website: string | null;
  description: string | null;
  is_verified: boolean;
  free_period_ends_at: string | null;
  boosts_remaining: number;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  posts_used: number;
  total_spend: number;
  is_banned: boolean;
  banned_at: string | null;
  ban_reason: string | null;
  abn_number: string | null;
  business_address: string | null;
  address_verified: boolean;
  verification_status: string;
  requires_reverification: boolean;
};

export type TeenProfile = {
  id: string;
  full_name: string;
  profile_picture_url: string | null;
  resume_url: string | null;
  skills: string[];
  interests: string[];
  experience_years: number;
  bio: string | null;
  phone: string | null;
  location: string | null;
  gamification_points: number;
  level: number;
  badges: any[];
  created_at: string;
  updated_at: string;
  age: number | null;
  latitude: number | null;
  longitude: number | null;
  search_radius: number;
  email_notifications_enabled: boolean;
  is_banned: boolean;
  banned_at: string | null;
  ban_reason: string | null;
  age_verified: boolean;
  parent_consent_required: boolean;
};

export type Application = {
  id: string;
  teen_id: string;
  job_id: string;
  cover_note: string | null;
  resume_url: string | null;
  status: 'pending' | 'viewed' | 'accepted' | 'rejected';
  applied_at: string;
  viewed_at: string | null;
  responded_at: string | null;
  created_at: string;
  employer_status: 'new' | 'viewed' | 'interviewing' | 'hired' | 'rejected';
  employer_notes: string | null;
};

export type Achievement = {
  id: string;
  name: string;
  description: string;
  icon: string;
  points: number;
  category: string;
  created_at: string;
};

export type SiteConfig = {
  id: string;
  launch_date: string;
  free_period_months: number;
  created_at: string;
  updated_at: string;
};

export type UserType = 'teen' | 'employer' | 'admin' | null;

export type Notification = {
  id: string;
  user_id: string;
  user_type: string;
  type: string;
  title: string;
  message: string;
  data: any;
  read: boolean;
  created_at: string;
};

export type JobReport = {
  id: string;
  job_id: string;
  reporter_id: string;
  reporter_type: string;
  report_reason: string;
  report_details: string | null;
  status: string;
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type EmployerVerification = {
  id: string;
  employer_id: string;
  abn_number: string | null;
  abn_status: string;
  business_name: string | null;
  business_address: string | null;
  address_verified: boolean;
  latitude: number | null;
  longitude: number | null;
  verification_date: string | null;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type JobModeration = {
  id: string;
  job_id: string;
  flagged: boolean;
  risk_level: string | null;
  flagged_keywords: string[];
  reason: string | null;
  review_status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type ParentContact = {
  id: string;
  teen_id: string;
  parent_email: string;
  parent_name: string | null;
  relationship: string | null;
  notify_on_application: boolean;
  notify_on_hire: boolean;
  verified: boolean;
  verification_token: string | null;
  created_at: string;
  updated_at: string;
};

export type PostCredit = {
  id: string;
  employer_id: string;
  credits_remaining: number;
  credits_purchased: number;
  last_purchase_at: string | null;
  created_at: string;
};

export type Transaction = {
  id: string;
  employer_id: string;
  stripe_payment_intent_id: string | null;
  stripe_charge_id: string | null;
  amount: number;
  currency: string;
  type: 'boost' | 'post_credit';
  quantity: number;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  metadata: any;
  created_at: string;
};

export type SiteAnalytics = {
  id: string;
  date: string;
  new_users: number;
  new_jobs: number;
  new_applications: number;
  total_views: number;
  map_views: number;
  revenue: number;
  created_at: string;
};

export type SystemConfig = {
  id: string;
  key: string;
  value: any;
  updated_at: string;
};
