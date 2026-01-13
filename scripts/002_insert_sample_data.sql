-- Insert sample users
INSERT INTO users (id, email, full_name, role)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'admin@polytrack.com', 'Admin User', 'admin'),
  ('00000000-0000-0000-0000-000000000002', 'operator@polytrack.com', 'Machine Operator', 'operator'),
  ('00000000-0000-0000-0000-000000000003', 'maintenance@polytrack.com', 'Maintenance Technician', 'maintenance'),
  ('00000000-0000-0000-0000-000000000004', 'manager@polytrack.com', 'Production Manager', 'manager');

-- Insert sample machines
INSERT INTO machines (id, name, manufacturer, type, year_built, mounting_dimensions_x, mounting_dimensions_y, shot_weight, output, opening_stroke, centering, location)
VALUES
  ('M001', 'Spritzgussmaschine Alpha', 'Arburg', 'Allrounder 470 H', 2020, 400, 400, 250, 100, 450, 'Zentrisch', 'Production Floor A'),
  ('M002', 'Spritzgussmaschine Beta', 'Engel', 'Victory 330/80', 2019, 350, 350, 180, 85, 400, 'Zentrisch', 'Production Floor B'),
  ('M003', 'Spritzgussmaschine Gamma', 'KraussMaffei', 'CX 160-750', 2021, 450, 450, 320, 95, 500, 'Hydraulisch', 'Production Floor A');

-- Insert sample tools
INSERT INTO tools (id, product, manufacturer, year_built, mounting_dimensions, cavities, part_weight, cycle_time, status)
VALUES
  ('WZ001', 'Kunststoffgehäuse A1', 'Hasco', 2020, '400x400', 2, 45.5, 35.2, 'in_use'),
  ('WZ002', 'Spritzgussteile B2', 'DME', 2019, '350x350', 4, 12.3, 28.5, 'available'),
  ('WZ003', 'Kunststoffprofile C3', 'ToolTech', 2021, '450x450', 1, 78.9, 42.0, 'maintenance');

-- Insert sample orders
INSERT INTO orders (id, customer, product, quantity, delivery_date, planned_start, planned_end, target_quantity, actual_quantity, status, machine_id, tool_id)
VALUES
  ('AUF001', 'Acme GmbH', 'Kunststoffgehäuse A1', 1000, '2023-08-15', '2023-07-25', '2023-08-10', 1000, 850, 'production', 'M001', 'WZ001'),
  ('AUF002', 'TechCorp AG', 'Spritzgussteile B2', 5000, '2023-09-01', '2023-08-10', '2023-08-25', 5000, 4800, 'shipping', 'M002', 'WZ002'),
  ('AUF003', 'InnoPlast KG', 'Kunststoffprofile C3', 2500, '2023-08-30', '2023-08-05', '2023-08-20', 2500, 2300, 'delayed', NULL, 'WZ003'),
  ('AUF004', 'PlastikPro GmbH', 'Spritzgussteile D4', 3000, '2023-09-15', '2023-08-20', '2023-09-10', 3000, 0, 'new', NULL, NULL),
  ('AUF005', 'TechInno AG', 'Kunststoffgehäuse E5', 1500, '2023-09-30', '2023-09-01', '2023-09-25', 1500, 0, 'planning', NULL, NULL);

-- Insert sample maintenance tasks
INSERT INTO maintenance_tasks (machine_id, tool_id, task_description, scheduled_date, status, technician, duration_hours)
VALUES
  ('M001', NULL, 'Routine maintenance check', '2023-08-15', 'planned', 'John Doe', 2.5),
  (NULL, 'WZ003', 'Tool repair', '2023-08-10', 'in_progress', 'Jane Smith', 4.0);

-- Insert sample machine data
INSERT INTO machine_data (machine_id, temperature, pressure, speed, material_level, energy_consumption, quality_index, shot_count, cycle_time, production_count)
VALUES
  ('M001', 185.5, 120.3, 85.2, 78.5, 45.2, 95.8, 1250, 35.2, 2500),
  ('M002', 190.2, 115.7, 80.5, 65.3, 48.9, 92.1, 980, 38.5, 1960),
  ('M003', 0, 0, 0, 45.8, 0, 0, 450, 0, 900);

-- Insert sample alarms
INSERT INTO alarms (machine_id, type, class, message, location)
VALUES
  ('M001', 'Temperature Warning', 'warning', 'Temperature exceeds normal range', 'Production Floor A'),
  ('M002', 'Pressure Alert', 'alarm', 'Critical pressure drop detected', 'Production Floor B');

-- Insert sample malfunction reports
INSERT INTO malfunction_reports (title, content, machine_id, reported_by, status, priority, tags)
VALUES
  ('Hydraulic Pressure Issue', 'Machine experiencing inconsistent hydraulic pressure', 'M002', '00000000-0000-0000-0000-000000000002', 'open', 'high', ARRAY['hydraulic', 'pressure']),
  ('Software Glitch', 'Control panel freezing intermittently', 'M001', '00000000-0000-0000-0000-000000000001', 'in_progress', 'medium', ARRAY['software', 'control']);

-- Update machines with current tools and orders
UPDATE machines SET current_tool = 'WZ001', order_id = 'AUF001' WHERE id = 'M001';
UPDATE machines SET current_tool = 'WZ002', order_id = 'AUF002' WHERE id = 'M002';
