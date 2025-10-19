/*
  # Fix Admin Infinite Recursion

  1. Changes
    - Drop ALL policies on admin_users that cause recursion
    - Create simple policy: users can only view their own admin record
    - No more circular dependencies

  2. Security
    - Users can only see if THEY are an admin
    - Cannot see other admins
    - Simple, direct check
*/

-- Drop ALL existing policies
DROP POLICY IF EXISTS "Super admins can manage admins" ON admin_users;
DROP POLICY IF EXISTS "Users can check own admin status" ON admin_users;
DROP POLICY IF EXISTS "Admins can view all admin users" ON admin_users;

-- Create single, simple policy
CREATE POLICY "Allow users to check if they are admin"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());
