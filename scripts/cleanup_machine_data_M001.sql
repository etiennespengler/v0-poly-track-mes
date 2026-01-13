-- Cleanup script for machine_data table
-- This script safely deletes rows for machine M001 that have no temperature data
-- (which indicates they were incorrectly created from production count updates)

-- First, let's see what we're dealing with (for verification)
-- Uncomment the following lines to preview before deletion:
-- SELECT COUNT(*) as total_invalid_rows
-- FROM machine_data
-- WHERE machine_id = 'M001' AND temperature IS NULL;

-- Delete invalid machine_data entries for M001
-- These are rows that were created from MQTT production counts but should never have been stored here
DELETE FROM machine_data
WHERE machine_id = 'M001'
  AND temperature IS NULL;

-- Verify the cleanup
SELECT 
  machine_id,
  COUNT(*) as remaining_rows,
  COUNT(*) FILTER (WHERE temperature IS NOT NULL) as rows_with_temperature,
  COUNT(*) FILTER (WHERE temperature IS NULL) as rows_without_temperature
FROM machine_data
WHERE machine_id = 'M001'
GROUP BY machine_id;
