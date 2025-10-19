/*
  # Admin Permissions & Role-Based Access Control

  ## Overview
  Creates a comprehensive admin system with role-based permissions where
  henrythatcher100@gmail.com is the super admin with full control.

  ## New Tables
  
  ### admin_roles
  Track admin user permissions
  - Super Admin: Full control over everything
  - Moderator: Can approve/reject jobs only
  - Analytics Viewer: Read-only access to analytics
  - User Manager: Can manage users but not system settings

  ### admin_activity_logs
  Track all admin actions for audit trail

  ## Features
  - Super admin can add/remove admins
  - Super admin can assign permissions to other admins
  - Activity logging for security
  - Automatic admin detection in auth flow
*/

-- Drop existing admin_users if needed and recreate with roles
DROP TABLE IF EXISTS admin_users CASCADE;

CREATE TABLE admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  role text DEFAULT 'moderator' CHECK (role IN ('super_admin', 'moderator', 'analytics_viewer', 'user_manager')),
  permissions jsonb DEFAULT '{
    "manage_admins": false,
    "manage_jobs": false,
    "manage_users": false,
    "view_analytics": false,
    "manage_settings": false,
    "manage_payments": false
  }'::jsonb,
  two_factor_enabled boolean DEFAULT false,
  two_factor_secret text,
  last_login_at timestamptz,
  login_attempts integer DEFAULT 0,
  created_by uuid REFERENCES admin_users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Admin activity logs
CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  action text NOT NULL,
  target_type text,
  target_id uuid,
  details jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Only admins can view admin_users
CREATE POLICY "Admins can view all admin users"
  ON admin_users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Super admins can manage other admins
CREATE POLICY "Super admins can manage admins"
  ON admin_users FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.role = 'super_admin'
    )
  );

-- Activity logs visible to all admins
CREATE POLICY "Admins can view activity logs"
  ON admin_activity_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_admin ON admin_activity_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_created ON admin_activity_logs(created_at);

-- Function to log admin activity
CREATE OR REPLACE FUNCTION log_admin_activity(
  p_action text,
  p_target_type text DEFAULT NULL,
  p_target_id uuid DEFAULT NULL,
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS void AS $$
BEGIN
  INSERT INTO admin_activity_logs (admin_id, action, target_type, target_id, details)
  VALUES (auth.uid(), p_action, p_target_type, p_target_id, p_details);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is super admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid()
    AND role = 'super_admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check admin permission
CREATE OR REPLACE FUNCTION has_admin_permission(permission_name text)
RETURNS boolean AS $$
DECLARE
  admin_perms jsonb;
BEGIN
  SELECT permissions INTO admin_perms
  FROM admin_users
  WHERE id = auth.uid();
  
  IF admin_perms IS NULL THEN
    RETURN false;
  END IF;
  
  RETURN (admin_perms->>permission_name)::boolean;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert super admin (henrythatcher100@gmail.com)
-- Note: This will only work after the user signs up first
DO $$
DECLARE
  admin_user_id uuid;
BEGIN
  -- Try to find existing user with this email
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = 'henrythatcher100@gmail.com'
  LIMIT 1;
  
  IF admin_user_id IS NOT NULL THEN
    -- User exists, make them super admin
    INSERT INTO admin_users (id, email, role, permissions)
    VALUES (
      admin_user_id,
      'henrythatcher100@gmail.com',
      'super_admin',
      jsonb_build_object(
        'manage_admins', true,
        'manage_jobs', true,
        'manage_users', true,
        'view_analytics', true,
        'manage_settings', true,
        'manage_payments', true
      )
    )
    ON CONFLICT (id) DO UPDATE SET
      role = 'super_admin',
      permissions = jsonb_build_object(
        'manage_admins', true,
        'manage_jobs', true,
        'manage_users', true,
        'view_analytics', true,
        'manage_settings', true,
        'manage_payments', true
      );
  END IF;
END $$;

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_admin_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_admin_updated_at ON admin_users;
CREATE TRIGGER trigger_admin_updated_at
  BEFORE UPDATE ON admin_users
  FOR EACH ROW
  EXECUTE FUNCTION update_admin_updated_at();
