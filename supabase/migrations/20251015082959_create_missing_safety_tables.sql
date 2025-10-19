/*
  # Create Missing Safety & Verification Tables

  1. New Tables
    - `employer_verification` - ABN and business verification
    - `job_moderation` - Content moderation for jobs
    - `job_reports` - User reports on jobs/employers
    - `blocked_employers` - Teen blocking feature
    - `admin_audit_log` - Admin action tracking
    - `parent_contacts` - Parent/guardian contacts

  2. New Columns
    - Add verification fields to employers
    - Add moderation fields to jobs
    - Add hire status to applications
    - Add age verification to teen_profiles

  3. Security
    - Full RLS on all tables
    - Admin-only access where appropriate
*/

-- Employer Verification Table
CREATE TABLE IF NOT EXISTS employer_verification (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid REFERENCES employers(id) ON DELETE CASCADE UNIQUE,
  abn_number text,
  abn_status text DEFAULT 'pending',
  business_name text,
  business_address text,
  address_verified boolean DEFAULT false,
  latitude numeric,
  longitude numeric,
  verification_date timestamptz,
  verification_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE employer_verification ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employers can view own verification"
  ON employer_verification FOR SELECT
  TO authenticated
  USING (auth.uid() = employer_id);

CREATE POLICY "Admins can view all verifications"
  ON employer_verification FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  );

CREATE POLICY "Admins can manage verifications"
  ON employer_verification FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  );

-- Job Moderation Table
CREATE TABLE IF NOT EXISTS job_moderation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES jobs(id) ON DELETE CASCADE,
  flagged boolean DEFAULT false,
  risk_level text,
  flagged_keywords text[],
  reason text,
  review_status text DEFAULT 'pending',
  reviewed_by uuid REFERENCES admin_users(id),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE job_moderation ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage moderation"
  ON job_moderation FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  );

-- Job Reports Table
CREATE TABLE IF NOT EXISTS job_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES jobs(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL,
  reporter_type text NOT NULL,
  report_reason text NOT NULL,
  report_details text,
  status text DEFAULT 'pending',
  admin_notes text,
  reviewed_by uuid REFERENCES admin_users(id),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE job_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create reports"
  ON job_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can view own reports"
  ON job_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id OR EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));

CREATE POLICY "Admins can manage reports"
  ON job_reports FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  );

-- Blocked Employers Table
CREATE TABLE IF NOT EXISTS blocked_employers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teen_id uuid REFERENCES teen_profiles(id) ON DELETE CASCADE,
  employer_id uuid REFERENCES employers(id) ON DELETE CASCADE,
  reason text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(teen_id, employer_id)
);

ALTER TABLE blocked_employers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teens can manage own blocks"
  ON blocked_employers FOR ALL
  TO authenticated
  USING (auth.uid() = teen_id)
  WITH CHECK (auth.uid() = teen_id);

-- Admin Audit Log Table
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES admin_users(id),
  action_type text NOT NULL,
  target_type text,
  target_id uuid,
  details jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view audit logs"
  ON admin_audit_log FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  );

CREATE POLICY "System can create audit logs"
  ON admin_audit_log FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  );

-- Parent Contacts Table
CREATE TABLE IF NOT EXISTS parent_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teen_id uuid REFERENCES teen_profiles(id) ON DELETE CASCADE UNIQUE,
  parent_email text NOT NULL,
  parent_name text,
  relationship text,
  notify_on_application boolean DEFAULT true,
  notify_on_hire boolean DEFAULT true,
  verified boolean DEFAULT false,
  verification_token text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE parent_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teens can manage own parent contacts"
  ON parent_contacts FOR ALL
  TO authenticated
  USING (auth.uid() = teen_id)
  WITH CHECK (auth.uid() = teen_id);

CREATE POLICY "Admins can view parent contacts"
  ON parent_contacts FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid())
  );

-- Add new columns to existing tables
ALTER TABLE employers ADD COLUMN IF NOT EXISTS abn_number text;
ALTER TABLE employers ADD COLUMN IF NOT EXISTS business_address text;
ALTER TABLE employers ADD COLUMN IF NOT EXISTS address_verified boolean DEFAULT false;
ALTER TABLE employers ADD COLUMN IF NOT EXISTS verification_status text DEFAULT 'unverified';
ALTER TABLE employers ADD COLUMN IF NOT EXISTS requires_reverification boolean DEFAULT false;

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS moderation_status text DEFAULT 'pending';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS flagged_content boolean DEFAULT false;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS admin_approved boolean DEFAULT false;

ALTER TABLE applications ADD COLUMN IF NOT EXISTS hire_status text DEFAULT 'applied';
ALTER TABLE applications ADD COLUMN IF NOT EXISTS hired_at timestamptz;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS hire_confirmed_by uuid;

ALTER TABLE teen_profiles ADD COLUMN IF NOT EXISTS age_verified boolean DEFAULT false;
ALTER TABLE teen_profiles ADD COLUMN IF NOT EXISTS parent_consent_required boolean DEFAULT false;

-- Update notifications table to add user_type if it doesn't exist
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_type text;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_employer_verification_employer ON employer_verification(employer_id);
CREATE INDEX IF NOT EXISTS idx_employer_verification_status ON employer_verification(abn_status);
CREATE INDEX IF NOT EXISTS idx_job_moderation_job ON job_moderation(job_id);
CREATE INDEX IF NOT EXISTS idx_job_moderation_flagged ON job_moderation(flagged);
CREATE INDEX IF NOT EXISTS idx_job_reports_status ON job_reports(status);
CREATE INDEX IF NOT EXISTS idx_blocked_employers_teen ON blocked_employers(teen_id);
CREATE INDEX IF NOT EXISTS idx_applications_hire_status ON applications(hire_status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, read);
