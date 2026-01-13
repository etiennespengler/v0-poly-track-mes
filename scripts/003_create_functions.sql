-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Function to get machine status with latest data
CREATE OR REPLACE FUNCTION get_machine_status(machine_id_param TEXT)
RETURNS TABLE (
  machine_id TEXT,
  name TEXT,
  manufacturer TEXT,
  type TEXT,
  status TEXT,
  current_tool TEXT,
  order_id TEXT,
  location TEXT,
  latest_temperature DECIMAL,
  latest_pressure DECIMAL,
  latest_speed DECIMAL,
  latest_material_level DECIMAL,
  latest_energy_consumption DECIMAL,
  latest_quality_index DECIMAL,
  latest_shot_count INTEGER,
  latest_cycle_time DECIMAL,
  latest_production_count INTEGER,
  last_updated TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    m.id,
    m.name,
    m.manufacturer,
    m.type,
    m.status,
    m.current_tool,
    m.order_id,
    m.location,
    md.temperature,
    md.pressure,
    md.speed,
    md.material_level,
    md.energy_consumption,
    md.quality_index,
    md.shot_count,
    md.cycle_time,
    md.production_count,
    md.timestamp
  FROM machines m
  LEFT JOIN LATERAL (
    SELECT * FROM machine_data 
    WHERE machine_data.machine_id = m.id 
    ORDER BY timestamp DESC 
    LIMIT 1
  ) md ON true
  WHERE m.id = machine_id_param;
END;
$$ LANGUAGE plpgsql;

-- Function to get production statistics
CREATE OR REPLACE FUNCTION get_production_statistics(start_date DATE, end_date DATE)
RETURNS TABLE (
  total_orders INTEGER,
  completed_orders INTEGER,
  total_production INTEGER,
  average_efficiency DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_orders,
    COUNT(CASE WHEN status = 'completed' THEN 1 END)::INTEGER as completed_orders,
    SUM(actual_quantity)::INTEGER as total_production,
    AVG(CASE WHEN target_quantity > 0 THEN (actual_quantity::DECIMAL / target_quantity) * 100 ELSE 0 END) as average_efficiency
  FROM orders
  WHERE planned_start >= start_date AND planned_end <= end_date;
END;
$$ LANGUAGE plpgsql;

-- Function to get unacknowledged alarms count
CREATE OR REPLACE FUNCTION get_unacknowledged_alarms_count()
RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT COUNT(*) FROM alarms WHERE acknowledged = FALSE);
END;
$$ LANGUAGE plpgsql;

-- Function to get machine utilization
CREATE OR REPLACE FUNCTION get_machine_utilization(machine_id_param TEXT, start_date DATE, end_date DATE)
RETURNS DECIMAL AS $$
DECLARE
  total_hours DECIMAL;
  production_hours DECIMAL;
BEGIN
  -- Calculate total hours in the period
  total_hours := EXTRACT(EPOCH FROM (end_date::timestamp - start_date::timestamp)) / 3600;
  
  -- Calculate production hours (when machine was active)
  SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE(end_time, NOW()) - start_time)) / 3600), 0)
  INTO production_hours
  FROM orders
  WHERE machine_id = machine_id_param
    AND start_time >= start_date::timestamp
    AND start_time <= end_date::timestamp;
  
  -- Return utilization percentage
  IF total_hours > 0 THEN
    RETURN (production_hours / total_hours) * 100;
  ELSE
    RETURN 0;
  END IF;
END;
$$ LANGUAGE plpgsql;
