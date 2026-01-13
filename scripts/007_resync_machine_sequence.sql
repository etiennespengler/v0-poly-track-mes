-- This script resynchronizes the machine_sequence to prevent duplicate key errors.
-- It sets the sequence's next value to be one greater than the maximum numeric ID currently in the machines table.

DO $$
DECLARE
    max_machine_id_num INTEGER;
BEGIN
    -- Find the maximum numeric part of existing machine IDs
    -- We assume machine IDs are in the format 'M' followed by a number (e.g., 'M001', 'M017')
    SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM 2) AS INTEGER)), 0)
    INTO max_machine_id_num
    FROM machines
    WHERE id ~ '^M[0-9]+$'; -- Ensure we only consider IDs matching the pattern

    -- Set the sequence's next value to be one greater than the max found ID
    -- The 'false' argument means the nextval() call will return max_machine_id_num + 1
    PERFORM SETVAL('machine_sequence', max_machine_id_num + 1, false);

    RAISE NOTICE 'Machine sequence resynchronized. Next machine ID will be M%', LPAD((max_machine_id_num + 1)::TEXT, 3, '0');
END $$;
