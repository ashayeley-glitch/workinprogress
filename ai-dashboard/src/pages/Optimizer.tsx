import { useState } from "react";
import { runOptimization } from "../services/api";

export default function Optimizer() {
  const [result, setResult] = useState<any>(null);

  const runAI = async () => {
    try {
      const res = await runOptimization({
        required_skills: ["uuid-react"],
        team_size: 4,
        max_util: 85,
      });

      setResult(res.data);
    } catch (error) {
      console.error("Optimization failed:", error);
    }
  };

  return (
    <div className="optimizer-view">
      <h1 className="text-2xl text-blue-400 mb-6">AI Resource Optimizer</h1>
      <button
        onClick={runAI}
        className="bg-blue-500 px-4 py-2 rounded text-white"
        style={{ cursor: 'pointer', border: 'none' }}
      >
        Run Optimization
      </button>

      {result && (
        <div className="mt-4 glass-card" style={{ padding: '2rem' }}>
          <h2 className="text-xl mb-4">Recommended Team</h2>
          <div className="team-list">
            {result.recommended_team.map((m: any) => (
              <div key={m.employee_id} className="p-4 mb-2 bg-gray-800 rounded flex justify-between">
                <span>{m.name}</span>
                <span className="text-blue-400 font-mono">{m.score}</span>
              </div>
            ))}
          </div>

          <p className="mt-3 text-gray-300 italic">
            {result.ai_narrative}
          </p>
        </div>
      )}
    </div>
  );
}
