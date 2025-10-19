/*
  # Fix Admin RLS Circular Dependency

  1. Changes
    - Drop the circular SELECT policy on admin_users
    - Add new policy that allows users to check if THEY are an admin
    - This fixes the issue where users can't read admin_users to verify their own admin status

  2. Security
    - Users can only see their own admin record
    - Prevents viewing other admins
    - Maintains security while fixing auth flow
*/

-- Drop the problematic circular policy
DROP POLICY IF EXISTS "Admins can view all admin users" ON admin_users;

-- Create a policy that allows users to check their own admin status
CREATE POLICY "Users can check own admin status"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Keep the super admin policy for managing other admins
-- (already exists, no change needed)
