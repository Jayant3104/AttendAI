import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  BarChart, Bar, RadialBarChart, RadialBar,
} from 'recharts'

const COLORS = ['#4f46e5', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#06b6d4']

// ─── AttendancePieChart ───────────────────────────────────────────────────────

export function AttendancePieChart({ present, absent }) {
  const data = [
    { name: 'Present', value: present || 0 },
    { name: 'Absent', value: absent || 0 },
  ]

  if (!present && !absent) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
        No data available
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={4}
          dataKey="value"
        >
          <Cell fill="#22c55e" />
          <Cell fill="#ef4444" />
        </Pie>
        <Tooltip
          contentStyle={{ borderRadius: '12px', border: '1px solid #e0e7ff', fontSize: '13px' }}
          formatter={(val, name) => [`${val} students`, name]}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: '13px', fontFamily: 'DM Sans, sans-serif' }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

// ─── WeeklyTrendChart ─────────────────────────────────────────────────────────

export function WeeklyTrendChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
        <XAxis
          dataKey="week"
          tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#9ca3af' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#9ca3af' }}
          axisLine={false}
          tickLine={false}
          domain={[0, 100]}
          unit="%"
        />
        <Tooltip
          contentStyle={{ borderRadius: '12px', border: '1px solid #e0e7ff', fontSize: '13px' }}
          formatter={(val) => [`${val}%`, 'Attendance']}
        />
        <Line
          type="monotone"
          dataKey="attendance"
          stroke="#4f46e5"
          strokeWidth={2.5}
          dot={{ fill: '#4f46e5', strokeWidth: 0, r: 4 }}
          activeDot={{ r: 6, fill: '#7c3aed' }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

// ─── SubjectBarChart ──────────────────────────────────────────────────────────

export function SubjectBarChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
        <XAxis
          dataKey="subject"
          tick={{ fontSize: 10, fontFamily: 'DM Sans', fill: '#9ca3af' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#9ca3af' }}
          axisLine={false}
          tickLine={false}
          domain={[0, 100]}
          unit="%"
        />
        <Tooltip
          contentStyle={{ borderRadius: '12px', border: '1px solid #e0e7ff', fontSize: '13px' }}
          formatter={(val) => [`${val}%`, 'Avg Attendance']}
        />
        <Bar dataKey="avg_attendance" fill="#4f46e5" radius={[6, 6, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ─── RadialAttendance ─────────────────────────────────────────────────────────

export function RadialAttendanceChart({ percentage }) {
  const data = [{ name: 'Attendance', value: percentage, fill: '#4f46e5' }]

  return (
    <div className="relative flex items-center justify-center">
      <ResponsiveContainer width={180} height={180}>
        <RadialBarChart
          cx="50%"
          cy="50%"
          innerRadius="60%"
          outerRadius="90%"
          data={data}
          startAngle={90}
          endAngle={-270}
        >
          <RadialBar background={{ fill: '#e0e7ff' }} dataKey="value" cornerRadius={8} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-heading font-bold text-primary-600">
          {percentage?.toFixed(1) || '0.0'}%
        </span>
        <span className="text-xs text-gray-400">Attendance</span>
      </div>
    </div>
  )
}

// ─── MonthlyBarChart ──────────────────────────────────────────────────────────

export function MonthlyBarChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
        <XAxis dataKey="month" tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#9ca3af' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#9ca3af' }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
        <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e0e7ff', fontSize: '13px' }} formatter={(val) => [`${val}%`, 'Attendance']} />
        <Bar dataKey="attendance" radius={[6, 6, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={`hsl(${244 + i * 15}, 70%, ${55 + i * 3}%)`} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
