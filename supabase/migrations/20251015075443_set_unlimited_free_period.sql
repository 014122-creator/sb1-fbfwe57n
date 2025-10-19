/*
  # Set Unlimited Free Period for Existing Employers

  1. Changes
    - Update all employers to have free_period_ends_at based on launch settings
    - Remove free_post_limit from system (now unlimited during free period)
    - Ensure post_credits table exists for all employers

  2. Notes
    - During free period: unlimited posts
    - After free period: 1 credit per position (5 positions = 5 credits)
    - Free period is 6 months from launch by default
*/

-- Function to set free period end date for all employers
DO $$
DECLARE
  launch_settings jsonb;
  launch_date timestamp with time zone;
  free_months integer;
  free_end_date timestamp with time zone;
BEGIN
  -- Get launch settings
  SELECT value INTO launch_settings
  FROM system_config
  WHERE key = 'launch_settings';

  IF launch_settings IS NOT NULL THEN
    launch_date := (launch_settings->>'launch_date')::timestamp with time zone;
    free_months := COALESCE((launch_settings->>'free_months')::integer, 6);
    
    -- Calculate free period end date
    free_end_date := launch_date + (free_months || ' months')::interval;
    
    -- Update all employers without free_period_ends_at
    UPDATE employers
    SET free_period_ends_at = free_end_date
    WHERE free_period_ends_at IS NULL;
  END IF;
END $$;

-- Ensure all employers have a post_credits record
INSERT INTO post_credits (employer_id, credits_remaining, credits_purchased, created_at)
SELECT 
  id,
  0,
  0,
  NOW()
FROM employers
WHERE NOT EXISTS (
  SELECT 1 FROM post_credits WHERE post_credits.employer_id = employers.id
);

-- Update system config to remove free_post_limit (now unlimited)
UPDATE system_config
SET value = jsonb_set(
  COALESCE(value, '{}'::jsonb),
  '{free_post_limit}',
  'null'::jsonb
)
WHERE key = 'launch_settings';
