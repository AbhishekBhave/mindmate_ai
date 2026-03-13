-- Add tags column to entries table
-- Run this SQL in your Supabase SQL editor

-- Add tags column (text array with default empty array)
ALTER TABLE entries ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Create GIN index for efficient tag searching
CREATE INDEX IF NOT EXISTS idx_entries_tags ON entries USING GIN(tags);

-- Create index for full-text search on content
CREATE INDEX IF NOT EXISTS idx_entries_content_search ON entries USING GIN(to_tsvector('english', content));
