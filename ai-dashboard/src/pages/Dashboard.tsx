import { useEffect, useState } from "react";
import { getUtilization } from "../services/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export default function Dashboard() {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    getUtilization().then(res => setData(res.data || []));
  }, []);

  const avg =
    data.reduce((a, b) => a + b.total_util_pct, 0) /
    (data.length || 1);

  return (
    <div className="dashboard-view">
      <h1 className="text-2xl text-blue-400 mb-4">
        Workforce Overview
      </h1>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-800 p-4 rounded">
          Employees: {data.length}
        </div>
        <div className="bg-gray-800 p-4 rounded">
          Avg Util: {avg.toFixed(1)}%
        </div>
        <div className="bg-gray-800 p-4 rounded">
          Over: {data.filter(e => e.util_zone === "over").length}
        </div>
      </div>

      {/* Chart */}
      <div className="chart-container glass-card" style={{ height: '400px', padding: '2rem' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" fontSize={12} />
            <YAxis stroke="rgba(255,255,255,0.3)" fontSize={12} />
            <Tooltip 
              contentStyle={{ backgroundColor: 'rgba(17, 24, 39, 0.8)', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
            />
            <Bar dataKey="total_util_pct" fill="#60a5fa" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
