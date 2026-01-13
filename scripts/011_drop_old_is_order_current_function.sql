-- Drop the function with the UUID parameter for p_machine_id if it exists
DROP FUNCTION IF EXISTS is_order_current_for_machine(uuid, uuid);
-- Drop the function with the TEXT parameter for p_machine_id and UUID for p_order_id if it exists
DROP FUNCTION IF EXISTS is_order_current_for_machine(text, uuid);
-- Drop the function with the TEXT parameter for both p_machine_id and p_order_id if it exists
DROP FUNCTION IF EXISTS is_order_current_for_machine(TEXT, TEXT);
