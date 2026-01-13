-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create sequences for custom IDs
CREATE SEQUENCE IF NOT EXISTS machine_sequence START 1;
CREATE SEQUENCE IF NOT EXISTS order_sequence START 1;
CREATE SEQUENCE IF NOT EXISTS tool_sequence START 1;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT CHECK (role IN ('admin', 'operator', 'maintenance', 'manager')) DEFAULT 'operator',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create machines table (aligned with your enhanced schema)
CREATE TABLE IF NOT EXISTS machines (
  id TEXT PRIMARY KEY DEFAULT 'M' || LPAD(NEXTVAL('machine_sequence')::TEXT, 3, '0'),
  name TEXT NOT NULL,
  manufacturer TEXT NOT NULL,
  type TEXT NOT NULL,
  year_built INTEGER NOT NULL,
  mounting_dimensions_x INTEGER NOT NULL,
  mounting_dimensions_y INTEGER NOT NULL,
  shot_weight INTEGER NOT NULL,
  output INTEGER NOT NULL,
  opening_stroke INTEGER NOT NULL,
  centering TEXT NOT NULL,
  current_tool TEXT,
  order_id TEXT,
  profile TEXT DEFAULT 'Standard',
  gateway_settings TEXT,
  config_settings TEXT,
  client_linked BOOLEAN DEFAULT FALSE,
  location TEXT NOT NULL DEFAULT 'Production Floor',
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'error', 'offline')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create orders table (renamed from production_orders)
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY DEFAULT 'AUF' || LPAD(NEXTVAL('order_sequence')::TEXT, 3, '0'),
  customer TEXT NOT NULL,
  product TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  delivery_date DATE NOT NULL,
  planned_start DATE NOT NULL,
  planned_end DATE NOT NULL,
  target_quantity INTEGER NOT NULL,
  actual_quantity INTEGER DEFAULT 0,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'planning', 'production', 'shipping', 'completed', 'delayed')),
  machine_id TEXT REFERENCES machines(id),
  tool_id TEXT,
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create tools table
CREATE TABLE IF NOT EXISTS tools (
  id TEXT PRIMARY KEY DEFAULT 'WZ' || LPAD(NEXTVAL('tool_sequence')::TEXT, 3, '0'),
  product TEXT NOT NULL,
  manufacturer TEXT NOT NULL,
  year_built INTEGER NOT NULL,
  mounting_dimensions TEXT NOT NULL,
  cavities INTEGER NOT NULL,
  part_weight DECIMAL NOT NULL,
  cycle_time DECIMAL,
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'in_use', 'maintenance', 'damaged')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create maintenance_tasks table
CREATE TABLE IF NOT EXISTS maintenance_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id TEXT REFERENCES machines(id),
  tool_id TEXT REFERENCES tools(id),
  task_description TEXT NOT NULL,
  scheduled_date DATE NOT NULL,
  completed_date DATE,
  status TEXT DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed', 'cancelled')),
  technician TEXT,
  duration_hours DECIMAL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT maintenance_target_check CHECK (machine_id IS NOT NULL OR tool_id IS NOT NULL)
);

-- Create alarms table (keeping existing structure but referencing new machine IDs)
CREATE TABLE IF NOT EXISTS alarms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  machine_id TEXT REFERENCES machines(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  class TEXT CHECK (class IN ('alarm', 'warning', 'info')) NOT NULL,
  message TEXT NOT NULL,
  location TEXT NOT NULL,
  acknowledged BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  acknowledged_by UUID REFERENCES users(id)
);

-- Create malfunction_reports table (keeping existing structure)
CREATE TABLE IF NOT EXISTS malfunction_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  machine_id TEXT REFERENCES machines(id) ON DELETE CASCADE,
  reported_by UUID REFERENCES users(id),
  status TEXT CHECK (status IN ('open', 'in_progress', 'resolved')) DEFAULT 'open',
  priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- Create machine_data table (enhanced with additional fields)
CREATE TABLE IF NOT EXISTS machine_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id TEXT NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
  temperature DECIMAL,
  pressure DECIMAL,
  speed DECIMAL,
  material_level DECIMAL,
  energy_consumption DECIMAL,
  quality_index DECIMAL,
  shot_count INTEGER,
  cycle_time DECIMAL,
  production_count INTEGER DEFAULT 0,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_machines_status ON machines(status);
CREATE INDEX IF NOT EXISTS idx_machines_manufacturer ON machines(manufacturer);
CREATE INDEX IF NOT EXISTS idx_machines_type ON machines(type);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_machine_id ON orders(machine_id);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_date ON orders(delivery_date);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer);
CREATE INDEX IF NOT EXISTS idx_tools_status ON tools(status);
CREATE INDEX IF NOT EXISTS idx_tools_product ON tools(product);
CREATE INDEX IF NOT EXISTS idx_maintenance_tasks_machine_id ON maintenance_tasks(machine_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_tasks_tool_id ON maintenance_tasks(tool_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_tasks_scheduled_date ON maintenance_tasks(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_maintenance_tasks_status ON maintenance_tasks(status);
CREATE INDEX IF NOT EXISTS idx_alarms_machine_id ON alarms(machine_id);
CREATE INDEX IF NOT EXISTS idx_alarms_acknowledged ON alarms(acknowledged);
CREATE INDEX IF NOT EXISTS idx_alarms_created_at ON alarms(created_at);
CREATE INDEX IF NOT EXISTS idx_malfunction_reports_machine_id ON malfunction_reports(machine_id);
CREATE INDEX IF NOT EXISTS idx_malfunction_reports_status ON malfunction_reports(status);
CREATE INDEX IF NOT EXISTS idx_machine_data_machine_id ON machine_data(machine_id);
CREATE INDEX IF NOT EXISTS idx_machine_data_timestamp ON machine_data(timestamp);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_machines_updated_at BEFORE UPDATE ON machines FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_tools_updated_at BEFORE UPDATE ON tools FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_maintenance_tasks_updated_at BEFORE UPDATE ON maintenance_tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_malfunction_reports_updated_at BEFORE UPDATE ON malfunction_reports FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
