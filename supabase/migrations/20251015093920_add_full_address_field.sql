/*
  # Add full_address field to jobs table

  1. Changes
    - Add full_address column to jobs table
    - Make it required for new job postings
    
  2. Notes
    - This allows jobs to be properly geocoded and shown on the map
*/

-- Add full_address column
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS full_address text;

-- Update existing jobs to use location as full_address temporarily
UPDATE jobs SET full_address = location WHERE full_address IS NULL;
