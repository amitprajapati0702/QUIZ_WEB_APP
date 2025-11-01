// src/pages/Dashboard.js
import React, { useEffect, useState } from "react";
import QuizCard from "../components/QuizCard";
import { getDeviconUrl } from "../utils/devicons";

export default function Dashboard({ api }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const res = await api.get('/quizzes');
      setQuizzes(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    (async () => { 
      setLoading(true); 
      try { const res = await api.get('/quizzes'); setQuizzes(res.data || []); } catch(e){ console.error(e); } finally { setLoading(false); } 
    })();
  }, [api]);

  const grouped = quizzes.reduce((acc, q) => {
    const lang = q.language || "General";
    acc[lang] = acc[lang] || [];
    acc[lang].push(q);
    return acc;
  }, {});

  return (
    <div className="p-6 bg-gradient-to-b from-slate-100 to-slate-200 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <div className="relative rounded-2xl overflow-hidden mb-6">
          <img src="https://source.unsplash.com/1600x600/?student,graduation,study,motivation" alt="hero" className="w-full h-56 object-cover brightness-90" />
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-700/40 via-transparent to-transparent"></div>
          <div className="absolute left-8 top-8 text-black">
            <h1 className="text-4xl font-bold drop-shadow">Sharpen your skills — start a quiz</h1>
            <p className="mt-2 text-lg drop-shadow/60">Practice, learn, and grow every day. "The future belongs to those who learn more skills and combine them in creative ways."</p>
            <div className="mt-4 flex items-center gap-3">
              <button onClick={fetchQuizzes} className="px-4 py-2 bg-white/90 text-indigo-700 rounded font-semibold">Browse Quizzes</button>
              <div className="text-sm opacity-90">{loading ? 'Loading quizzes...' : `${quizzes.length} quizzes available`}</div>
            </div>
          </div>
        </div>

        {!loading && Object.keys(grouped).length > 0 && (
          <div className="space-y-8">
            {Object.keys(grouped).map((lang) => (
              <section key={lang}>
                <div className="flex items-center gap-3 mb-4">
                  {getDeviconUrl(lang) ? (
                    <img
                      src={getDeviconUrl(lang)}
                      alt={lang}
                      className="w-8 h-8 object-contain"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold">{String(lang || 'G')[0].toUpperCase()}</div>
                  )}
                  <h2 className="text-2xl font-semibold">{lang}</h2>
                </div>
                <div className="space-y-4">
                  {grouped[lang].map((q) => (
                    <QuizCard key={q._id} quiz={q} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
