// src/pages/Analytics.js
import React, { useEffect, useState } from "react";

function StatCard({ title, value, hint, children }) {
  return (
    <div className="bg-white shadow rounded-lg p-5 flex-1">
      <div className="text-sm text-gray-500">{title}</div>
      <div className="mt-2 text-2xl font-bold text-gray-800">{value}</div>
      {hint && <div className="text-xs text-gray-400 mt-1">{hint}</div>}
      {children}
    </div>
  );
}

export default function Analytics({ api }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let mounted = true;
    api.get("/attempts").then(res => {
      if (mounted) setData(res.data || { attempts: [], totalQuizzes: 0, averageScore: 0 });
    }).catch(err => { console.error(err); if (mounted) setData({ attempts: [], totalQuizzes: 0, averageScore: 0 }); });
    return () => (mounted = false);
  }, [api]);

  if (!data) return <div className="p-6">Loading analytics...</div>;

  const attempts = data.attempts || [];
  const recent = [...attempts].sort((a,b)=> new Date(b.attemptedAt) - new Date(a.attemptedAt)).slice(0,6);

  // Export attempts to CSV (client-side)
  const exportCSV = () => {
    if (!attempts || attempts.length === 0) return alert('No attempts to export');
    const headers = ['quizTitle', 'score', 'status', 'attemptedAt'];
    const rows = attempts.map(a => [
      `"${(a.quizTitle||'').replace(/"/g,'""')}"`,
      a.score,
      a.status,
      new Date(a.attemptedAt).toISOString()
    ].join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quizpulse_attempts_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-sky-50 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800">Analytics</h1>
            <p className="text-sm text-slate-500">Insights into recent quiz performance and trends</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => exportCSV()} className="inline-flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur rounded-md border text-sm text-slate-700">
              Export
            </button>
            <div className="text-right">
              <div className="text-xs text-slate-500">Last updated</div>
              <div className="text-sm text-slate-600">{new Date().toLocaleString()}</div>
            </div>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatCard title="Total Quizzes" value={data.totalQuizzes || 0} hint="Quizzes attempted in your account" />
          <StatCard title="Average Score" value={`${(data.averageScore || 0).toFixed(2)}%`} hint="Mean score across attempts">
            <div className="w-full bg-slate-100 h-2 rounded mt-3">
              <div className="h-2 bg-gradient-to-r from-emerald-400 to-blue-500 rounded" style={{ width: `${Math.min(100, data.averageScore || 0)}%` }} />
            </div>
          </StatCard>
          <StatCard title="Attempts" value={attempts.length} hint="Total recorded attempts" />
        </section>

        <section className="mb-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-3">Recent Attempts</h2>
          {recent.length === 0 ? (
            <div className="bg-white shadow rounded-lg p-6 text-center text-slate-600">No attempts yet — take a quiz to see analytics here.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recent.map((a, idx) => (
                <div key={idx} className="bg-white shadow rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm text-slate-500">{a.quizTitle || 'Untitled Quiz'}</div>
                      <div className="mt-1 text-lg font-semibold text-slate-800">{a.score}% <span className="text-sm font-normal text-slate-500">({a.status})</span></div>
                    </div>
                    <div className="text-right text-xs text-slate-400">{new Date(a.attemptedAt).toLocaleString()}</div>
                  </div>
                  <div className="mt-3">
                    <div className="w-full bg-slate-100 h-2 rounded">
                      <div className={`h-2 rounded ${a.score >= 75 ? 'bg-emerald-400' : a.score >= 50 ? 'bg-yellow-400' : 'bg-red-400'}`} style={{ width: `${Math.min(100, a.score)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h3 className="text-lg font-medium text-slate-800 mb-3">All Attempts</h3>
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-xs text-slate-500">Quiz</th>
                  <th className="px-4 py-3 text-xs text-slate-500">Score</th>
                  <th className="px-4 py-3 text-xs text-slate-500">Status</th>
                  <th className="px-4 py-3 text-xs text-slate-500">Attempted</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a, idx) => (
                  <tr key={idx} className="border-t last:border-b">
                    <td className="px-4 py-3">{a.quizTitle || 'Untitled'}</td>
                    <td className="px-4 py-3">{a.score}%</td>
                    <td className="px-4 py-3">{a.status}</td>
                    <td className="px-4 py-3">{new Date(a.attemptedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
