/*
  # Add Admin Job Management Permissions

  1. Changes
    - Add policy for admins to view all jobs
    - Add policy for admins to delete any job
    - Add policy for admins to update any job

  2. Security
    - Only authenticated admins can manage jobs
    - Checks admin_users table for verification
*/

-- Admins can view all jobs
CREATE POLICY "Admins can view all jobs"
  ON jobs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Admins can delete any job
CREATE POLICY "Admins can delete any job"
  ON jobs
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Admins can update any job
CREATE POLICY "Admins can update any job"
  ON jobs
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );
