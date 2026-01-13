-- Add thingsboard_access_token column to machines table
ALTER TABLE machines
ADD COLUMN thingsboard_access_token TEXT;

-- Optional: If you want to backfill existing machines with a placeholder or NULL
-- UPDATE machines SET thingsboard_access_token = NULL WHERE thingsboard_access_token IS NULL;
