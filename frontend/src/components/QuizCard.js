// src/components/QuizCard.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDeviconUrl } from "../utils/devicons";

export default function QuizCard({ quiz }) {
  const navigate = useNavigate();

  const startQuiz = () => {
    navigate(`/quiz/${quiz._id}`);
  };

  // show a compact left-side logo and main content on the right
  const devicon = getDeviconUrl(quiz?.language);
  const [logoError, setLogoError] = useState(false);
  const [logoSrc, setLogoSrc] = useState(devicon);

  return (
    <div
      onClick={startQuiz}
      role="button"
      tabIndex={0}
      className="bg-white rounded-lg shadow hover:shadow-xl transition cursor-pointer overflow-hidden flex flex-row items-stretch"
      style={{ minHeight: 120 }}
    >
      {/* left column: language logo */}
      <div className="w-28 flex-shrink-0 bg-slate-50 flex items-center justify-center p-3">
        {logoSrc && !logoError ? (
          <img
            src={logoSrc}
            alt={quiz?.language || "language"}
            className="w-16 h-16 object-contain"
            onError={() => {
              // Try a couple of fallback filenames used by devicon (plain vs original)
              const name = getDeviconUrl(quiz?.language) ? getDeviconUrl(quiz?.language).split('/').slice(-2)[0] : null;
              if (name && logoSrc && logoSrc.endsWith('-original.svg')) {
                const alt = `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${name}/${name}-plain.svg`;
                console.warn('Devicon original failed, trying plain:', alt);
                setLogoSrc(alt);
                return;
              }
              // final fallback: mark error to show initial avatar
              console.warn('Devicon failed to load for', quiz?.language, 'src:', logoSrc);
              setLogoError(true);
            }}
          />
        ) : (
          <div className="w-14 h-14 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-semibold text-lg">
            {quiz?.language ? String(quiz.language)[0].toUpperCase() : "Q"}
          </div>
        )}
      </div>

      {/* main content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h2 className="text-lg font-semibold">{quiz?.title || "Untitled Quiz"}</h2>
              <p className="text-sm text-slate-600 mt-2">{quiz?.language || "General"} • {quiz?.durationSeconds ? Math.ceil(quiz.durationSeconds/60) : '—'} min</p>
            </div>
            <div className="text-sm text-slate-500">{Array.isArray(quiz?.questions) ? quiz.questions.length : (quiz?.questions || 0)} Q</div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={(e) => { e.stopPropagation(); startQuiz(); }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Start Quiz
          </button>
        </div>
      </div>
    </div>
  );
}
