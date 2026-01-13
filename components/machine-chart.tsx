"use client"

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

const data = [
  { time: "00:00", cycleTime: 16.5 },
  { time: "01:00", cycleTime: 16.2 },
  { time: "02:00", cycleTime: 16.8 },
  { time: "03:00", cycleTime: 17.0 },
  { time: "04:00", cycleTime: 16.7 },
  { time: "05:00", cycleTime: 16.5 },
  { time: "06:00", cycleTime: 16.3 },
  { time: "07:00", cycleTime: 16.6 },
  { time: "08:00", cycleTime: 16.9 },
  { time: "09:00", cycleTime: 17.1 },
  { time: "10:00", cycleTime: 16.8 },
  { time: "11:00", cycleTime: 16.6 },
]

export function MachineChart({ machineId }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <XAxis dataKey="time" />
        <YAxis />
        <Tooltip />
        <Line type="monotone" dataKey="cycleTime" stroke="#8884d8" />
      </LineChart>
    </ResponsiveContainer>
  )
}
