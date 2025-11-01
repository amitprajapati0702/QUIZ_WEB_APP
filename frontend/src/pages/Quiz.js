// frontend/src/pages/Quiz.js
import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getDeviconUrl } from "../utils/devicons";

export default function Quiz({ api }) {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const attemptIdRef = useRef(null);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const hadPositiveRef = useRef(false);
  const containerRef = useRef(null);
  const [started, setStarted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const qRefs = useRef([]);
  // track violation count locally for immediate UX (server is authoritative)
  // (removed local violation counter — we forfeit immediately on leave)

  // Load quiz metadata when route param changes (but do not start attempt yet)
  useEffect(() => {
    let mounted = true;
    if (!quizId) return;
    // Fetch quiz now so questions render immediately and the Start button only triggers attempt creation
    setLoading(true);
    setLoadError(null);
    const doFetch = async () => {
      try {
        const res = await api.get(`/quizzes/${quizId}`);
        if (!mounted) return;
        setQuiz(res.data);
      } catch (err) {
        console.error('Failed to load quiz (public)', err);
        if (!mounted) return;
        // try admin endpoint as a fallback (useful if route differs or user is admin)
        try {
          const adminRes = await api.get(`/admin/quizzes/${quizId}`);
          if (!mounted) return;
          setQuiz(adminRes.data);
          return;
        } catch (adminErr) {
          console.error('Failed to load quiz (admin fallback)', adminErr);
          const status = err?.response?.status || adminErr?.response?.status || 'network';
          const msg = err?.response?.data?.message || adminErr?.response?.data?.message || err.message || 'Failed to load quiz';
          setLoadError(`(${status}) ${msg}`);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    doFetch();
    return () => { mounted = false; };
  }, [quizId, api]);

  // Start attempt: call backend to create attempt and set timer
  const startAttempt = async () => {
    try {
      // create attempt on server first to get authoritative endAt and sampled questions
      const res = await api.post(`/attempts/start/${quizId}`);
      setAttemptId(res.data.attemptId);
      attemptIdRef.current = res.data.attemptId;
      setQuiz(res.data.quiz || quiz || {});
      setAnswers([]);
  setCurrentQ(0);
      // compute time left using server endAt
      const serverEnd = res.data.endAt ? new Date(res.data.endAt).getTime() : null;
      let ttl = 0;
      if (serverEnd && !isNaN(serverEnd)) ttl = Math.floor((serverEnd - Date.now())/1000);
      if (ttl <= 0) ttl = (res.data.quiz && res.data.quiz.durationSeconds) ? res.data.quiz.durationSeconds : 60;
      setTimeLeft(ttl);
      if (ttl > 0) hadPositiveRef.current = true;
      setStarted(true);
    } catch (err) {
      console.error(err);
      alert('Failed to start quiz');
    }
  };

  // Run timer only when quiz is started
  useEffect(() => {
    if (!started) return undefined;
    const interval = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [started]);

  // auto-submit when timeLeft reaches zero
  useEffect(() => {
    // Only auto-submit when we've observed a running timer (prevents immediate submit if server endAt was already passed)
    if (timeLeft === 0 && attemptIdRef.current && hadPositiveRef.current) {
      // submit automatically (best-effort)
      api.post(`/attempts/${attemptIdRef.current}/submit`, { answers }).then(res => {
        // navigate to dashboard after alert
        alert(`Time is up. Your score: ${res.data.score}/${res.data.total}`);
        navigate('/Dashboard');
      }).catch(err => {
        // ignore errors here
      });
    }
  }, [timeLeft, answers, api, navigate]);

  // When started, attach handlers to detect visibility and blur. If user leaves the tab or window
  // we immediately forfeit the attempt (server-side authoritative) and navigate away.
  useEffect(() => {
    if (!started) return;
    const id = attemptIdRef.current;
    // Forfeit immediately if the page becomes hidden (tab change). For blur (focus loss) we
    // use a short grace period because some browser actions (clicking address bar, devtools)
    // can cause blur without the user leaving the tab.
    const blurTimerRef = { current: null };
    const GRACE_MS = 2000; // 2 seconds

    const handleVisibility = () => {
      if (document.hidden && id) {
        api.post(`/attempts/${id}/forfeit`).catch(()=>{});
        alert('You left the quiz — your attempt has been forfeited.');
        navigate('/dashboard');
      }
    };

    const handleBlur = () => {
      // start a timer; if focus returns quickly, cancel it
      if (!id) return;
      blurTimerRef.current = setTimeout(() => {
        api.post(`/attempts/${id}/forfeit`).catch(()=>{});
        alert('You left the quiz — your attempt has been forfeited.');
        navigate('/dashboard');
      }, GRACE_MS);
    };

    const handleFocus = () => {
      if (blurTimerRef.current) {
        clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, [started, api, navigate]);

  const selectAnswer = (qIndex, optionIndex) => {
    setAnswers(prev => {
      const filtered = prev.filter(a => a.questionIndex !== qIndex);
      return [...filtered, { questionIndex: qIndex, selectedIndex: optionIndex }];
    });
  };

  const goToQuestion = (i) => {
    setCurrentQ(i);
    const el = qRefs.current[i];
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const submitQuiz = async (explicitAttemptId) => {
    const id = explicitAttemptId || attemptIdRef.current || attemptId;
    if (!id) return alert('No attempt in progress');
    if (!window.confirm('Submit quiz now? You will not be able to change answers.')) return;
    try {
      const res = await api.post(`/attempts/${id}/submit`, { answers });
      alert(`Your score: ${res.data.score}/${res.data.total}`);
      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      alert('Submit failed');
    }
  };

  // fullscreen removed: no enter/continue buttons

  if (loading) return <div className="p-6">Loading quiz...</div>;
  if (loadError) return (
    <div className="p-6 text-red-600">
      <div className="mb-2">Error loading quiz: {loadError}</div>
      <div className="space-x-2">
        <button onClick={() => { setLoading(true); setLoadError(null); api.get(`/quizzes/${quizId}`).then(r => setQuiz(r.data)).catch(e => setLoadError(e?.response?.data?.message || e.message)).finally(() => setLoading(false)); }} className="px-3 py-1 bg-blue-600 text-white rounded">Retry</button>
        <button onClick={() => navigate('/dashboard')} className="px-3 py-1 bg-gray-300 text-gray-800 rounded">Back</button>
      </div>
    </div>
  );
  if (!quiz && !started) return <div className="p-6">Quiz not available</div>;

  const inputsDisabled = !started; // disable inputs until the user starts (fullscreen requested)

  return (
    <div ref={containerRef} className="min-h-screen p-6 bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-6xl mx-auto">
        <div className="rounded-2xl overflow-hidden shadow mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 opacity-90" />
            <div className="relative p-8 text-white flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-lg bg-white/10 flex items-center justify-center text-4xl font-bold">
                  {quiz.language ? (<img src={getDeviconUrl(quiz.language) || ''} alt={quiz.language} className="w-12 h-12 object-contain" onError={(e)=>{e.target.style.display='none'}} />) : quiz.language}
                </div>
                <div>
                  <h1 className="text-3xl font-extrabold">{quiz.title}</h1>
                  <p className="opacity-90 mt-1">{quiz.language} • {Math.ceil((quiz.durationSeconds||0)/60)} min • {quiz.questions?.length || 0} questions</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm opacity-90">Time Left</div>
                <div className="text-2xl font-mono">{Math.floor(timeLeft/60)}:{String(timeLeft%60).padStart(2,'0')}</div>
              </div>
            </div>
          </div>
        </div>

        {!started ? (
          <div className="bg-white rounded-2xl shadow p-8 text-center">
            <p className="text-lg text-gray-700 mb-4">Get ready — this quiz will test your {quiz.language} skills.</p>
            <div className="flex items-center justify-center gap-4">
              <button onClick={startAttempt} className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full text-lg shadow-lg">Start Quiz</button>
              <button onClick={() => navigate('/dashboard')} className="px-6 py-3 bg-gray-100 rounded-full">Back to Dashboard</button>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              {quiz.questions && quiz.questions.map((q, idx) => (
                <div key={idx} ref={el => qRefs.current[idx] = el} className={`bg-white p-6 rounded-lg shadow transition ${currentQ===idx ? 'ring-2 ring-indigo-200 scale-101' : ''}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm text-gray-500">Question {idx+1}</div>
                      <div className="font-semibold text-lg mt-2">{q.questionText}</div>
                    </div>
                    <div className="text-sm text-gray-400">{Math.ceil((quiz.durationSeconds||0)/60)} min</div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-1 md:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const selected = answers.some(a => a.questionIndex === idx && a.selectedIndex === oIdx);
                      return (
                        <button
                          key={oIdx}
                          onClick={() => { if (!inputsDisabled) { selectAnswer(idx, oIdx); setCurrentQ(Math.min(idx+1, (quiz.questions?.length||1)-1)); } }}
                          className={`text-left p-4 rounded-lg border flex items-center gap-4 transition ${selected ? 'bg-indigo-50 border-indigo-300' : 'bg-white hover:shadow-lg'}`}
                        >
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold ${selected ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-800'}`}>
                            {String.fromCharCode(65 + oIdx)}
                          </div>
                          <div className="flex-1">{opt}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-gray-600">Answer progress: {answers.length}/{quiz.questions?.length || 0}</div>
                <div className="flex gap-2">
                  <button onClick={() => goToQuestion(Math.max(0, currentQ-1))} className="px-4 py-2 bg-gray-100 rounded">Previous</button>
                  <button onClick={() => goToQuestion(Math.min((quiz.questions?.length||1)-1, currentQ+1))} className="px-4 py-2 bg-gray-100 rounded">Next</button>
                </div>
              </div>
            </div>

            <aside className="space-y-4">
              <div className="sticky top-6 bg-white p-4 rounded-lg shadow">
                <div className="text-sm text-gray-500">Timer</div>
                <div className="text-3xl font-mono mt-2">{Math.floor(timeLeft/60)}:{String(timeLeft%60).padStart(2,'0')}</div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-3 overflow-hidden">
                  <div className="bg-indigo-600 h-2 rounded-full" style={{ width: `${((quiz.durationSeconds - timeLeft)/quiz.durationSeconds)*100}%` }} />
                </div>
                <div className="mt-3 text-sm text-gray-600">Progress</div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {(quiz.questions || []).map((_, i) => {
                    const answered = answers.some(a => a.questionIndex === i);
                    return (
                      <button key={i} onClick={() => goToQuestion(i)} className={`w-10 h-10 rounded-full flex items-center justify-center text-sm ${i===currentQ ? 'ring-2 ring-indigo-300' : ''} ${answered ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'}`}>
                        {i+1}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4">
                  <button onClick={() => submitQuiz(attemptIdRef.current)} className="w-full px-4 py-2 bg-green-600 text-white rounded">Submit Quiz</button>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
