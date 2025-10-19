/*
  # Add function to count auth users for admin dashboard

  1. New Functions
    - `get_auth_users_count()` - Returns total count of authenticated users from auth.users table
    
  2. Security
    - Function is SECURITY DEFINER to allow reading from auth schema
    - Only accessible to authenticated users (admins will use this)
*/

-- Create function to count auth users
CREATE OR REPLACE FUNCTION get_auth_users_count()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN (SELECT COUNT(*)::integer FROM auth.users);
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_auth_users_count() TO authenticated;
