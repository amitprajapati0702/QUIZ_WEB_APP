// frontend/src/App.js
import React, { useState, useEffect, useMemo } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { createApi } from "./api/axios";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import QuizPage from "./pages/Quiz";
import Analytics from "./pages/Analytics";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";

function App() {
  const [accessToken, setAccessToken] = useState(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const api = useMemo(
    () => createApi(() => accessToken, (t) => setAccessToken(t)),
    [accessToken]
  );
  const isAuthenticated = !!accessToken;
  const [profile, setProfile] = useState(null);

  // Try to silently refresh access token on app start so page reloads keep the session
  const initRef = React.useRef(false);
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    let mounted = true;
    (async () => {
      try {
        const res = await api.post('/auth/refresh');
        const newAccess = res.data?.accessToken;
        if (mounted && newAccess) setAccessToken(newAccess);
      } catch (e) {
        // no-op: user remains unauthenticated
      }
      finally {
        // mark that initial auth check finished so protected routes won't redirect prematurely
        if (mounted) setAuthInitialized(true);
      }
    })();
    return () => { mounted = false; };
  }, [api]);

  // If the user regains focus or the network comes back, try to refresh.
  // If refresh fails (server restarted and refresh token invalid), force navigation to register.
  useEffect(() => {
    let mounted = true;
    const checkRefreshAndRedirect = async () => {
      try {
        await api.post('/auth/refresh');
        return; // still valid
      } catch (e) {
        // refresh failed — clear auth and redirect to register
        if (!mounted) return;
        setAccessToken(null);
        try { window.location.href = '/register'; } catch(_) { /* ignore */ }
      }
    };

    const onFocus = () => { checkRefreshAndRedirect(); };
    const onOnline = () => { checkRefreshAndRedirect(); };
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    return () => { mounted = false; window.removeEventListener('focus', onFocus); window.removeEventListener('online', onOnline); };
  }, [api]);

  useEffect(() => {
    let mounted = true;
    if (isAuthenticated) {
      api
        .get("/profile")
        .then((r) => {
          if (mounted) setProfile(r.data);
        })
        .catch(() => {
          if (mounted) setProfile(null);
        });
    } else {
      setProfile(null);
    }
    return () => {
      mounted = false;
    };
  }, [isAuthenticated, api]);

  const handleLogout = async () => {
    await api.post("/auth/logout");
    setAccessToken(null);
  };

  return (
    <BrowserRouter>
      {/* Header */}
  <header className="bg-gradient-to-r from-primary via-secondary to-primary text-white shadow-lg">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shadow-md">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="white"
                className="w-6 h-6"
              >
                <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 14h-2v-2h2v2zm0-4h-2V6h2v6z" />
              </svg>
            </div>
            <div>
              <div className="text-lg font-semibold">Quiz Pulse</div>
              <div className="text-xs opacity-80">
                Fast, fair quizzes for learners
              </div>
            </div>
          </div>

          {/* Navbar */}
          <nav className="space-x-4 font-medium flex items-center">
            <Link className="hover:text-blue-500" to="/">
              Home
            </Link>
            {isAuthenticated && (
              <Link className="hover:text-blue-500" to="/dashboard">
                Dashboard
              </Link>
            )}
            {isAuthenticated && (
              <Link className="hover:text-blue-500" to="/analytics">
                Analytics
              </Link>
            )}
            {isAuthenticated && (
              <Link className="hover:text-blue-500" to="/profile">
                Profile
              </Link>
            )}
            {isAuthenticated && profile?.isAdmin && (
              <Link className="hover:text-purple-500" to="/admin">
                Admin
              </Link>
            )}
            {!isAuthenticated ? (
              <>
                <Link className="hover:text-green-500" to="/login">
                  Login
                </Link>
                <Link className="hover:text-green-500" to="/register">
                  Register
                </Link>
              </>
            ) : (
              <button
                onClick={handleLogout}
                className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded transition"
              >
                Logout
              </button>
            )}
            {isAuthenticated && (
              <Link
                to="/profile"
                className="ml-4 flex items-center"
                aria-label="Profile"
              >
                <div
                  className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center"
                  style={{ minWidth: 32 }}
                >
                  <span className="text-sm font-medium text-gray-700">
                    {profile?.name && profile.name[0]
                      ? profile.name[0].toUpperCase()
                      : "U"}
                  </span>
                </div>
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-slate-100 to-slate-200">
        <Routes>
          {/* ✅ Home Page with Bootstrap Carousel */}
          <Route path="/" element={<Home api={api} isAuthenticated={isAuthenticated} />} />

          {/* Other Routes */}
          <Route
            path="/login"
            element={<Login api={api} setAccessToken={setAccessToken} />}
          />
          <Route path="/register" element={<Register api={api} />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated} authInitialized={authInitialized}>
                <Dashboard api={api} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/quiz/:quizId"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated} authInitialized={authInitialized}>
                <QuizPage api={api} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated} authInitialized={authInitialized}>
                <Analytics api={api} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated} authInitialized={authInitialized}>
                <Admin api={api} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute isAuthenticated={isAuthenticated} authInitialized={authInitialized}>
                <Profile api={api} onProfileUpdate={(p) => setProfile(p)} />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;
