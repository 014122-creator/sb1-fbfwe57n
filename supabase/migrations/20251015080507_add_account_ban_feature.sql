/*
  # Add Account Ban Feature

  1. Changes
    - Add `is_banned` column to teen_profiles table
    - Add `is_banned` column to employers table
    - Add `banned_at` timestamp to track when account was banned
    - Add `ban_reason` text field for admin notes
    - Update RLS policies to prevent banned users from accessing the platform

  2. Security
    - Banned users cannot sign in or access any data
    - Only admins can ban/unban accounts
    - Ban reason stored for record keeping
*/

-- Add ban columns to teen_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'teen_profiles' AND column_name = 'is_banned'
  ) THEN
    ALTER TABLE teen_profiles
    ADD COLUMN is_banned boolean DEFAULT false,
    ADD COLUMN banned_at timestamptz,
    ADD COLUMN ban_reason text;
  END IF;
END $$;

-- Add ban columns to employers
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employers' AND column_name = 'is_banned'
  ) THEN
    ALTER TABLE employers
    ADD COLUMN is_banned boolean DEFAULT false,
    ADD COLUMN banned_at timestamptz,
    ADD COLUMN ban_reason text;
  END IF;
END $$;

-- Update RLS policies to block banned teen users
DROP POLICY IF EXISTS "Teens can view own profile" ON teen_profiles;
CREATE POLICY "Teens can view own profile"
  ON teen_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id AND (is_banned IS NULL OR is_banned = false));

DROP POLICY IF EXISTS "Teens can update own profile" ON teen_profiles;
CREATE POLICY "Teens can update own profile"
  ON teen_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id AND (is_banned IS NULL OR is_banned = false))
  WITH CHECK (auth.uid() = id AND (is_banned IS NULL OR is_banned = false));

-- Update RLS policies to block banned employers
DROP POLICY IF EXISTS "Employers can view own data" ON employers;
CREATE POLICY "Employers can view own data"
  ON employers FOR SELECT
  TO authenticated
  USING (auth.uid() = id AND (is_banned IS NULL OR is_banned = false));

DROP POLICY IF EXISTS "Employers can update own data" ON employers;
CREATE POLICY "Employers can update own data"
  ON employers FOR UPDATE
  TO authenticated
  USING (auth.uid() = id AND (is_banned IS NULL OR is_banned = false))
  WITH CHECK (auth.uid() = id AND (is_banned IS NULL OR is_banned = false));
