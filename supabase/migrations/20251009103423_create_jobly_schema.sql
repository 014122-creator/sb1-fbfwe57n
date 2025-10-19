/*
  # Create Jobly Database Schema

  ## Overview
  Creates the complete database structure for Jobly - a teen-focused job finding platform.

  ## New Tables

  ### 1. `employers`
  - `id` (uuid, primary key) - Unique employer identifier
  - `email` (text, unique) - Employer email for login
  - `company_name` (text) - Business/company name
  - `contact_phone` (text) - Contact phone number
  - `created_at` (timestamptz) - Account creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 2. `jobs`
  - `id` (uuid, primary key) - Unique job listing identifier
  - `employer_id` (uuid, foreign key) - Links to employer who posted
  - `title` (text) - Job title/position
  - `company_name` (text) - Display company name
  - `description` (text) - Job description
  - `job_type` (text) - Type: casual, part-time, online, etc.
  - `pay_rate` (text) - Pay information (e.g., "$15/hour")
  - `location` (text) - Job location address/suburb
  - `latitude` (numeric) - Geographic latitude for location-based search
  - `longitude` (numeric) - Geographic longitude for location-based search
  - `contact_email` (text) - Application contact email
  - `contact_link` (text) - Optional application link/URL
  - `is_boosted` (boolean) - Whether listing is boosted/featured
  - `boost_expires_at` (timestamptz) - When boost expires
  - `is_approved` (boolean) - Moderation status
  - `created_at` (timestamptz) - Listing creation date
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - Enable RLS on all tables
  - Employers can only view/edit their own data
  - Jobs are publicly readable (for teens browsing)
  - Only authenticated employers can create/update jobs
  - Only approved jobs are visible to public

  ## Notes
  - Free posting and boosting for first 6 months (handled in app logic)
  - Latitude/longitude enable location-based sorting
  - Moderation system via is_approved flag
*/

-- Create employers table
CREATE TABLE IF NOT EXISTS employers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  company_name text NOT NULL,
  contact_phone text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES employers(id) ON DELETE CASCADE,
  title text NOT NULL,
  company_name text NOT NULL,
  description text NOT NULL,
  job_type text NOT NULL DEFAULT 'casual',
  pay_rate text NOT NULL,
  location text NOT NULL,
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  contact_email text,
  contact_link text,
  is_boosted boolean DEFAULT false,
  boost_expires_at timestamptz,
  is_approved boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE employers ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

-- Employers policies
CREATE POLICY "Employers can view own profile"
  ON employers FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Employers can update own profile"
  ON employers FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Anyone can create employer account"
  ON employers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Jobs policies - Public can view approved jobs
CREATE POLICY "Anyone can view approved jobs"
  ON jobs FOR SELECT
  TO anon, authenticated
  USING (is_approved = true);

CREATE POLICY "Employers can view own jobs"
  ON jobs FOR SELECT
  TO authenticated
  USING (auth.uid() = employer_id);

CREATE POLICY "Employers can create jobs"
  ON jobs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = employer_id);

CREATE POLICY "Employers can update own jobs"
  ON jobs FOR UPDATE
  TO authenticated
  USING (auth.uid() = employer_id)
  WITH CHECK (auth.uid() = employer_id);

CREATE POLICY "Employers can delete own jobs"
  ON jobs FOR DELETE
  TO authenticated
  USING (auth.uid() = employer_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_jobs_approved ON jobs(is_approved);
CREATE INDEX IF NOT EXISTS idx_jobs_boosted ON jobs(is_boosted);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_employer ON jobs(employer_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_employers_updated_at
  BEFORE UPDATE ON employers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at
  BEFORE UPDATE ON jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();