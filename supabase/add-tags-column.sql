-- Add tags column to entries table
-- This migration adds tagging support for journal entries

-- Add tags column as text array with default empty array
ALTER TABLE entries ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Add index for efficient tag searching using GIN (Generalized Inverted Index)
CREATE INDEX IF NOT EXISTS idx_entries_tags ON entries USING GIN(tags);

-- Add a comment explaining the column
COMMENT ON COLUMN entries.tags IS 'Array of user-defined tags for categorizing and filtering entries';
