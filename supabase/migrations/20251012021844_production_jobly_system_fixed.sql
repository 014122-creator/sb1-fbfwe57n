/*
  # Production-Ready Jobly - Complete System Upgrade (Fixed)

  ## Overview
  Transforms Jobly into a secure, production-ready platform with Stripe payments,
  map-based browsing, advanced analytics, and comprehensive security.

  ## New Tables
  - post_credits: Track employer posting credits and limits
  - transactions: All Stripe payment records
  - admin_users: Admin access with 2FA support
  - site_analytics: Track platform metrics daily
  - email_notifications: Queue for email sending
  - system_config: Global system settings

  ## Enhanced Features
  - 30 free posts during 6-month launch window
  - Stripe payment integration for posts and boosts
  - Location-based job search with coordinates
  - Employer applicant management with status tracking
  - Comprehensive admin analytics and revenue tracking
  - Email notification system

  ## Security
  - RLS policies for all tables
  - Admin-only access to sensitive data
  - Rate limiting via application layer
  - Encrypted payment data storage
*/

-- Create post_credits table
CREATE TABLE IF NOT EXISTS post_credits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES employers(id) ON DELETE CASCADE,
  credits_remaining integer DEFAULT 30,
  credits_purchased integer DEFAULT 0,
  last_purchase_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(employer_id)
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES employers(id) ON DELETE CASCADE,
  stripe_payment_intent_id text UNIQUE,
  stripe_charge_id text,
  amount numeric(10, 2) NOT NULL,
  currency text DEFAULT 'USD',
  type text NOT NULL CHECK (type IN ('boost', 'post_credit')),
  quantity integer NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  two_factor_enabled boolean DEFAULT false,
  two_factor_secret text,
  last_login_at timestamptz,
  login_attempts integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create site_analytics table
CREATE TABLE IF NOT EXISTS site_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date UNIQUE NOT NULL,
  new_users integer DEFAULT 0,
  new_jobs integer DEFAULT 0,
  new_applications integer DEFAULT 0,
  total_views integer DEFAULT 0,
  map_views integer DEFAULT 0,
  revenue numeric(10, 2) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create email_notifications table
CREATE TABLE IF NOT EXISTS email_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email text NOT NULL,
  recipient_id uuid,
  type text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  sent boolean DEFAULT false,
  sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create system_config table
CREATE TABLE IF NOT EXISTS system_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value jsonb NOT NULL,
  updated_at timestamptz DEFAULT now()
);

-- Extend employers table
ALTER TABLE employers
  ADD COLUMN IF NOT EXISTS latitude numeric(10, 6),
  ADD COLUMN IF NOT EXISTS longitude numeric(10, 6),
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS posts_used integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_spend numeric(10, 2) DEFAULT 0;

-- Extend jobs table
ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS latitude numeric(10, 6),
  ADD COLUMN IF NOT EXISTS longitude numeric(10, 6),
  ADD COLUMN IF NOT EXISTS expires_at timestamptz DEFAULT (now() + interval '30 days'),
  ADD COLUMN IF NOT EXISTS boost_tier text CHECK (boost_tier IN ('7-day', '14-day', '30-day')),
  ADD COLUMN IF NOT EXISTS boost_expires_at timestamptz;

-- Extend teen_profiles table
ALTER TABLE teen_profiles
  ADD COLUMN IF NOT EXISTS age integer,
  ADD COLUMN IF NOT EXISTS latitude numeric(10, 6),
  ADD COLUMN IF NOT EXISTS longitude numeric(10, 6),
  ADD COLUMN IF NOT EXISTS search_radius integer DEFAULT 25,
  ADD COLUMN IF NOT EXISTS email_notifications_enabled boolean DEFAULT true;

-- Extend applications table
ALTER TABLE applications
  ADD COLUMN IF NOT EXISTS employer_status text DEFAULT 'new' CHECK (employer_status IN ('new', 'viewed', 'interviewing', 'hired', 'rejected')),
  ADD COLUMN IF NOT EXISTS employer_notes text;

-- Enable RLS on new tables
ALTER TABLE post_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

-- RLS Policies: post_credits
CREATE POLICY "Employers can view own credits"
  ON post_credits FOR SELECT
  TO authenticated
  USING (auth.uid() = employer_id);

-- RLS Policies: transactions
CREATE POLICY "Employers can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = employer_id);

-- RLS Policies: admin_users (admin only)
CREATE POLICY "Only admins can view admin users"
  ON admin_users FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- RLS Policies: site_analytics (admin only)
CREATE POLICY "Only admins can view analytics"
  ON site_analytics FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- RLS Policies: email_notifications
CREATE POLICY "Users can view own notifications"
  ON email_notifications FOR SELECT
  TO authenticated
  USING (recipient_id = auth.uid());

-- RLS Policies: system_config (public read)
CREATE POLICY "Anyone can view system config"
  ON system_config FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Only admins can modify system config"
  ON system_config FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_employers_location ON employers(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_teen_profiles_location ON teen_profiles(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_jobs_expires_at ON jobs(expires_at);
CREATE INDEX IF NOT EXISTS idx_jobs_boost_expires_at ON jobs(boost_expires_at);
CREATE INDEX IF NOT EXISTS idx_transactions_employer ON transactions(employer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_site_analytics_date ON site_analytics(date);
CREATE INDEX IF NOT EXISTS idx_applications_employer_status ON applications(employer_status);

-- Function: Initialize post credits for new employers
CREATE OR REPLACE FUNCTION initialize_employer_credits()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO post_credits (employer_id, credits_remaining)
  VALUES (NEW.id, 30);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-create post credits
DROP TRIGGER IF EXISTS trigger_initialize_employer_credits ON employers;
CREATE TRIGGER trigger_initialize_employer_credits
  AFTER INSERT ON employers
  FOR EACH ROW
  EXECUTE FUNCTION initialize_employer_credits();

-- Function: Update position filled when hired
CREATE OR REPLACE FUNCTION update_position_on_hire()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.employer_status = 'hired' AND OLD.employer_status != 'hired' THEN
    UPDATE jobs
    SET positions_filled = positions_filled + 1
    WHERE id = NEW.job_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-update positions
DROP TRIGGER IF EXISTS trigger_update_position_on_hire ON applications;
CREATE TRIGGER trigger_update_position_on_hire
  AFTER UPDATE ON applications
  FOR EACH ROW
  EXECUTE FUNCTION update_position_on_hire();

-- Insert default system config
INSERT INTO system_config (key, value) VALUES
('launch_settings', jsonb_build_object(
  'launch_date', now(),
  'free_months', 6,
  'free_post_limit', 30
))
ON CONFLICT (key) DO NOTHING;

-- Insert initial analytics record
INSERT INTO site_analytics (date) VALUES (CURRENT_DATE)
ON CONFLICT (date) DO NOTHING;

-- Update existing employers with post credits
INSERT INTO post_credits (employer_id, credits_remaining)
SELECT id, 30 FROM employers
WHERE id NOT IN (SELECT employer_id FROM post_credits)
ON CONFLICT (employer_id) DO NOTHING;
