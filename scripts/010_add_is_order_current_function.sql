CREATE OR REPLACE FUNCTION is_order_current_for_machine(p_machine_id TEXT, p_order_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    current_order_id TEXT;
BEGIN
    -- Find the order that is currently "active" for the given machine.
    -- An active order is one that is assigned to the machine, has a planned start date,
    -- and its actual_quantity is less than its target_quantity.
    -- We order by planned_start to get the earliest active order.
    SELECT id INTO current_order_id
    FROM orders
    WHERE machine_id = p_machine_id
      AND planned_start IS NOT NULL
      AND actual_quantity < target_quantity
    ORDER BY planned_start ASC
    LIMIT 1;

    -- If no current order is found, or if the found current order's ID matches p_order_id, return true.
    -- This logic implies that if an order is assigned, and it's the earliest uncompleted order,
    -- it is considered "current". If no order is uncompleted, then no order is current.
    RETURN current_order_id IS NOT NULL AND current_order_id = p_order_id;
END;
$$;
