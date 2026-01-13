-- This script adds a 'firmware' column to the 'machines' table if it doesn't already exist.
-- This column will store JSON configuration for machine firmware.

DO $$
BEGIN
    -- Check if the 'firmware' column exists in the 'machines' table
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'machines'
        AND column_name = 'firmware'
    ) THEN
        -- Add the 'firmware' column
        ALTER TABLE public.machines
        ADD COLUMN firmware JSONB; -- Using JSONB for better performance with JSON data

        -- Optional: Add a comment for documentation
        COMMENT ON COLUMN public.machines.firmware IS 'JSON configuration for machine firmware, including network and ThingsBoard settings.';

        RAISE NOTICE 'Column "firmware" added to table "machines".';
    ELSE
        RAISE NOTICE 'Column "firmware" already exists in table "machines". No action taken.';
    END IF;
END
$$;

-- If you need to migrate existing data or set default values, you can add more statements here.
-- For example, to set a default empty JSON object for existing rows:
UPDATE public.machines SET firmware = '{}'::jsonb WHERE firmware IS NULL;
