/*
  # Upgrade Jobly to Full Production Platform

  ## Overview
  Transforms Jobly into a comprehensive dual-account platform with gamification,
  AI recommendations, application tracking, and global 6-month free posting period.

  ## New Tables

  ### 1. `site_config`
  Global configuration including launch date for free period calculations
  - `id` (uuid, primary key)
  - `launch_date` (timestamptz) - Website launch date for free period
  - `free_period_months` (integer) - Duration of free period (default 6)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. `teen_profiles`
  Extended profile data for teen users
  - `id` (uuid, primary key, links to auth.users)
  - `full_name` (text)
  - `profile_picture_url` (text)
  - `resume_url` (text)
  - `skills` (text array)
  - `interests` (text array)
  - `experience_years` (numeric)
  - `bio` (text)
  - `phone` (text)
  - `location` (text)
  - `gamification_points` (integer)
  - `level` (integer)
  - `badges` (jsonb array)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 3. `applications`
  Track teen job applications
  - `id` (uuid, primary key)
  - `teen_id` (uuid, foreign key to teen_profiles)
  - `job_id` (uuid, foreign key to jobs)
  - `cover_note` (text)
  - `resume_url` (text)
  - `status` (text) - pending, viewed, accepted, rejected
  - `applied_at` (timestamptz)
  - `viewed_at` (timestamptz)
  - `responded_at` (timestamptz)
  - `created_at` (timestamptz)

  ### 4. `saved_jobs`
  Teen saved/bookmarked jobs
  - `id` (uuid, primary key)
  - `teen_id` (uuid, foreign key)
  - `job_id` (uuid, foreign key)
  - `created_at` (timestamptz)

  ### 5. `notifications`
  System notifications for all users
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key to auth.users)
  - `type` (text) - job_match, application_update, milestone, free_period_warning, etc.
  - `title` (text)
  - `message` (text)
  - `data` (jsonb)
  - `read` (boolean)
  - `created_at` (timestamptz)

  ### 6. `boost_purchases`
  Track boost purchases and usage
  - `id` (uuid, primary key)
  - `employer_id` (uuid, foreign key)
  - `quantity` (integer)
  - `price_paid` (numeric)
  - `stripe_payment_id` (text)
  - `purchased_at` (timestamptz)
  - `created_at` (timestamptz)

  ### 7. `job_views`
  Track job listing views for analytics
  - `id` (uuid, primary key)
  - `job_id` (uuid, foreign key)
  - `viewer_id` (uuid, nullable)
  - `ip_address` (text)
  - `created_at` (timestamptz)

  ### 8. `achievements`
  Gamification achievements catalog
  - `id` (uuid, primary key)
  - `name` (text)
  - `description` (text)
  - `icon` (text)
  - `points` (integer)
  - `category` (text)
  - `created_at` (timestamptz)

  ### 9. `user_achievements`
  Track earned achievements
  - `id` (uuid, primary key)
  - `teen_id` (uuid, foreign key)
  - `achievement_id` (uuid, foreign key)
  - `earned_at` (timestamptz)

  ## Modified Tables

  ### `employers`
  - Add `logo_url`, `website`, `description`, `is_verified`, `free_period_ends_at`, `boosts_remaining`

  ### `jobs`
  - Add `positions_available`, `positions_filled`, `deadline`, `skill_tags`, `view_count`, `application_count`

  ## Security
  - RLS policies for all new tables
  - Teens can only view/edit own profile and applications
  - Employers can only view applications for their jobs
  - Admins can view/moderate all content

  ## Notes
  - Global launch date determines free period for all employers
  - Gamification points awarded for profile completion, applications, etc.
  - AI matching uses skills, experience, and location
  - Notifications generated for key events
*/

-- Create site_config table
CREATE TABLE IF NOT EXISTS site_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  launch_date timestamptz NOT NULL DEFAULT now(),
  free_period_months integer DEFAULT 6,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Insert default site config
INSERT INTO site_config (launch_date, free_period_months)
VALUES (now(), 6)
ON CONFLICT DO NOTHING;

-- Create teen_profiles table
CREATE TABLE IF NOT EXISTS teen_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  profile_picture_url text,
  resume_url text,
  skills text[] DEFAULT '{}',
  interests text[] DEFAULT '{}',
  experience_years numeric DEFAULT 0,
  bio text,
  phone text,
  location text,
  gamification_points integer DEFAULT 0,
  level integer DEFAULT 1,
  badges jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create applications table
CREATE TABLE IF NOT EXISTS applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teen_id uuid NOT NULL REFERENCES teen_profiles(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  cover_note text,
  resume_url text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'viewed', 'accepted', 'rejected')),
  applied_at timestamptz DEFAULT now(),
  viewed_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(teen_id, job_id)
);

-- Create saved_jobs table
CREATE TABLE IF NOT EXISTS saved_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teen_id uuid NOT NULL REFERENCES teen_profiles(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(teen_id, job_id)
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  data jsonb DEFAULT '{}'::jsonb,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create boost_purchases table
CREATE TABLE IF NOT EXISTS boost_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES employers(id) ON DELETE CASCADE,
  quantity integer NOT NULL,
  price_paid numeric(10, 2) NOT NULL,
  stripe_payment_id text,
  purchased_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create job_views table
CREATE TABLE IF NOT EXISTS job_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  viewer_id uuid,
  ip_address text,
  created_at timestamptz DEFAULT now()
);

-- Create achievements table
CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  points integer DEFAULT 0,
  category text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create user_achievements table
CREATE TABLE IF NOT EXISTS user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teen_id uuid NOT NULL REFERENCES teen_profiles(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at timestamptz DEFAULT now(),
  UNIQUE(teen_id, achievement_id)
);

-- Alter employers table
ALTER TABLE employers 
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS website text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS free_period_ends_at timestamptz,
  ADD COLUMN IF NOT EXISTS boosts_remaining integer DEFAULT 0;

-- Alter jobs table
ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS positions_available integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS positions_filled integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS deadline timestamptz,
  ADD COLUMN IF NOT EXISTS skill_tags text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS view_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS application_count integer DEFAULT 0;

-- Enable RLS on new tables
ALTER TABLE site_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE teen_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE boost_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

-- RLS Policies: site_config (public read)
CREATE POLICY "Anyone can view site config"
  ON site_config FOR SELECT
  TO anon, authenticated
  USING (true);

-- RLS Policies: teen_profiles
CREATE POLICY "Teens can view own profile"
  ON teen_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Teens can update own profile"
  ON teen_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Anyone can create teen profile"
  ON teen_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Employers can view teen profiles for applications"
  ON teen_profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE a.teen_id = teen_profiles.id
      AND j.employer_id = auth.uid()
    )
  );

-- RLS Policies: applications
CREATE POLICY "Teens can view own applications"
  ON applications FOR SELECT
  TO authenticated
  USING (auth.uid() = teen_id);

CREATE POLICY "Teens can create applications"
  ON applications FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = teen_id);

CREATE POLICY "Employers can view applications for their jobs"
  ON applications FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = applications.job_id
      AND jobs.employer_id = auth.uid()
    )
  );

CREATE POLICY "Employers can update application status"
  ON applications FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = applications.job_id
      AND jobs.employer_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = applications.job_id
      AND jobs.employer_id = auth.uid()
    )
  );

-- RLS Policies: saved_jobs
CREATE POLICY "Teens can manage own saved jobs"
  ON saved_jobs FOR ALL
  TO authenticated
  USING (auth.uid() = teen_id)
  WITH CHECK (auth.uid() = teen_id);

-- RLS Policies: notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies: boost_purchases
CREATE POLICY "Employers can view own boost purchases"
  ON boost_purchases FOR SELECT
  TO authenticated
  USING (auth.uid() = employer_id);

-- RLS Policies: job_views (insert only, no read for privacy)
CREATE POLICY "Anyone can log job views"
  ON job_views FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- RLS Policies: achievements (public read)
CREATE POLICY "Anyone can view achievements"
  ON achievements FOR SELECT
  TO anon, authenticated
  USING (true);

-- RLS Policies: user_achievements
CREATE POLICY "Teens can view own achievements"
  ON user_achievements FOR SELECT
  TO authenticated
  USING (auth.uid() = teen_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_teen_profiles_location ON teen_profiles(location);
CREATE INDEX IF NOT EXISTS idx_teen_profiles_skills ON teen_profiles USING gin(skills);
CREATE INDEX IF NOT EXISTS idx_applications_teen ON applications(teen_id);
CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_saved_jobs_teen ON saved_jobs(teen_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_job_views_job ON job_views(job_id);
CREATE INDEX IF NOT EXISTS idx_jobs_skill_tags ON jobs USING gin(skill_tags);
CREATE INDEX IF NOT EXISTS idx_jobs_deadline ON jobs(deadline);

-- Create function to update employer free period on signup
CREATE OR REPLACE FUNCTION set_employer_free_period()
RETURNS TRIGGER AS $$
DECLARE
  config_launch_date timestamptz;
  config_free_months integer;
BEGIN
  SELECT launch_date, free_period_months INTO config_launch_date, config_free_months
  FROM site_config
  ORDER BY created_at DESC
  LIMIT 1;
  
  NEW.free_period_ends_at := config_launch_date + (config_free_months || ' months')::interval;
  NEW.boosts_remaining := 10;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for employer signup
DROP TRIGGER IF EXISTS trigger_set_employer_free_period ON employers;
CREATE TRIGGER trigger_set_employer_free_period
  BEFORE INSERT ON employers
  FOR EACH ROW
  EXECUTE FUNCTION set_employer_free_period();

-- Create function to increment job application count
CREATE OR REPLACE FUNCTION increment_job_application_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE jobs
  SET application_count = application_count + 1
  WHERE id = NEW.job_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new applications
DROP TRIGGER IF EXISTS trigger_increment_application_count ON applications;
CREATE TRIGGER trigger_increment_application_count
  AFTER INSERT ON applications
  FOR EACH ROW
  EXECUTE FUNCTION increment_job_application_count();

-- Create function to award points for actions
CREATE OR REPLACE FUNCTION award_gamification_points(
  teen_user_id uuid,
  points_to_add integer
)
RETURNS void AS $$
DECLARE
  current_points integer;
  new_level integer;
BEGIN
  UPDATE teen_profiles
  SET gamification_points = gamification_points + points_to_add
  WHERE id = teen_user_id
  RETURNING gamification_points INTO current_points;
  
  new_level := FLOOR(current_points / 100) + 1;
  
  UPDATE teen_profiles
  SET level = new_level
  WHERE id = teen_user_id;
END;
$$ LANGUAGE plpgsql;

-- Insert default achievements
INSERT INTO achievements (name, description, icon, points, category) VALUES
('First Step', 'Complete your profile', 'user-check', 50, 'profile'),
('Resume Ready', 'Upload your first resume', 'file-text', 30, 'profile'),
('Job Hunter', 'Apply to your first job', 'briefcase', 40, 'application'),
('Go Getter', 'Apply to 5 jobs', 'target', 75, 'application'),
('Career Explorer', 'Apply to 10 jobs', 'map', 100, 'application'),
('Early Bird', 'Apply within 24 hours of job posting', 'sunrise', 60, 'speed'),
('Perfect Match', 'Apply to a 90%+ match job', 'star', 80, 'match'),
('Bookworm', 'Save 5 jobs for later', 'bookmark', 40, 'engagement'),
('Week Warrior', 'Apply to 3 jobs in one week', 'calendar', 70, 'consistency'),
('Monthly Master', 'Apply to 10 jobs in one month', 'award', 150, 'consistency')
ON CONFLICT DO NOTHING;

-- Update existing employer records with free period
UPDATE employers
SET free_period_ends_at = (
  SELECT launch_date + (free_period_months || ' months')::interval
  FROM site_config
  ORDER BY created_at DESC
  LIMIT 1
),
boosts_remaining = 10
WHERE free_period_ends_at IS NULL;

-- Update existing jobs with default values
UPDATE jobs
SET 
  positions_available = 1,
  positions_filled = 0,
  deadline = created_at + interval '30 days',
  view_count = 0,
  application_count = 0
WHERE positions_available IS NULL;
