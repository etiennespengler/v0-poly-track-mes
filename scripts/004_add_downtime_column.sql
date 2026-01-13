-- Add a simple downtime column to machines table
ALTER TABLE machines 
ADD COLUMN IF NOT EXISTS downtime_minutes INTEGER DEFAULT 0;

-- Add some sample downtime data to existing machines
UPDATE machines SET downtime_minutes = 400 WHERE id = 'M001';
UPDATE machines SET downtime_minutes = 300 WHERE id = 'M002';
UPDATE machines SET downtime_minutes = 300 WHERE id = 'M003';
UPDATE machines SET downtime_minutes = 200 WHERE id = 'M004';
UPDATE machines SET downtime_minutes = 150 WHERE id = 'M005';
UPDATE machines SET downtime_minutes = 100 WHERE id = 'M006';
