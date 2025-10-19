/*
  # Fix post_credits RLS Policy for Employer Sign-Up

  1. Changes
    - Add INSERT policy for post_credits table to allow system trigger to create records
    - Add UPDATE policy for post_credits table to allow employers to use credits
    
  2. Security
    - INSERT policy allows authenticated users to create their own record
    - UPDATE policy allows employers to update only their own credits
*/

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Employers can view own credits" ON post_credits;

-- Recreate SELECT policy
CREATE POLICY "Employers can view own credits"
  ON post_credits FOR SELECT
  TO authenticated
  USING (auth.uid() = employer_id);

-- Add INSERT policy for new employer sign-ups
CREATE POLICY "System can create credit records"
  ON post_credits FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = employer_id);

-- Add UPDATE policy for credit usage
CREATE POLICY "Employers can update own credits"
  ON post_credits FOR UPDATE
  TO authenticated
  USING (auth.uid() = employer_id)
  WITH CHECK (auth.uid() = employer_id);
