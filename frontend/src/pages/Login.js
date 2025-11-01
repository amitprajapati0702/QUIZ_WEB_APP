import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Login({ api, setAccessToken }) {
  const [form, setForm] = useState({ email: "", password: "", remember: false });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // client-side validations
  const emailRe = /^\S+@\S+\.\S+$/;
  if (!emailRe.test(form.email)) { setError('Please enter a valid email'); setLoading(false); return; }
  if (!form.password || form.password.length < 6) { setError('Password must be at least 6 characters'); setLoading(false); return; }
  const payload = { email: form.email, password: form.password };
      const res = await api.post("/auth/login", payload, { withCredentials: true });
      const accessToken = res.data?.accessToken;
      if (accessToken && typeof setAccessToken === "function") setAccessToken(accessToken);
      navigate("/dashboard");
    } catch (err) {
      // Show a friendly message for invalid credentials (401)
      if (err?.response?.status === 401) {
        setError('Invalid email or password. Please check and try again.');
      } else {
        setError(err.response?.data?.message || "Login failed. Please try again later.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-100 to-indigo-50 p-6">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 overflow-hidden">
        {/* Left video / info */}
        <div className="hidden md:flex flex-col items-center justify-center bg-accent text-white p-0 overflow-hidden relative">
          <video className="absolute inset-0 w-full h-full object-cover" src="/videos/Quiz.mp4" autoPlay muted loop playsInline />
          <div className="absolute inset-0 z-20 flex items-start justify-center p-4 pointer-events-none">
            {/* subtle top gradient for legibility; no blur so video stays crisp */}
            <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-b from-black/10 to-transparent" />
            <div className="relative z-30 pointer-events-auto text-center px-4 pt-4">
              <h3 className="text-2xl md:text-3xl font-bold mb-1 text-black">QuizPulse Login</h3>
              <p className="text-sm md:text-sm text-black/90 mb-3">Securely manage quizzes and monitor attempts.</p>
            </div>
          </div>
        </div>

        {/* Right: form */}
        <div className="p-8 md:p-12">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Welcome back</h2>
          <p className="text-sm text-gray-500 mb-6">Sign in to manage quizzes and view analytics.</p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 mb-4 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-600 mb-2 text-sm">Email</label>
              <input
                type="email"
                name="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300 transition"
              />
            </div>

            <div>
              <label className="block text-gray-600 mb-2 text-sm">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Your password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300 transition"
                />
                <button type="button" onClick={()=>setShowPassword(s=>!s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="inline-flex items-center">
                <input type="checkbox" name="remember" checked={form.remember} onChange={handleChange} className="mr-2" />
                <span className="text-gray-600">Remember me</span>
              </label>
              <button type="button" onClick={()=>{ setForgotMode(true); }} className="text-blue-600 hover:underline">Forgot?</button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`${loading ? 'bg-accent/60 cursor-not-allowed' : 'bg-accent hover:bg-accent-dark'} w-full py-3 text-white font-semibold rounded-lg transition`}
            >
              {loading ? 'Logging in...' : 'Sign in'}
            </button>
          </form>

          {/* OAuth removed — classic email/password only */}

          <p className="mt-6 text-center text-gray-500 text-sm">
            Don't have an account?{' '}
            <span className="text-blue-600 hover:underline cursor-pointer" onClick={() => navigate('/register')}>Create one</span>
          </p>
        </div>
        </div>
      </div>
      {forgotMode && <ForgotReset api={api} visible={forgotMode} email={form.email} onClose={()=>setForgotMode(false)} />}
    </>
  );
}

// Forgot/reset UI overlay (renders at root of file for clarity)
export function ForgotReset({ api, visible, email, onClose }) {
  const [stage, setStage] = React.useState('request'); // 'request' | 'confirm'
  const [emailInput, setEmailInput] = React.useState(email || '');
  const [token, setToken] = React.useState('');
  const [newPass, setNewPass] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [msg, setMsg] = React.useState('');

  React.useEffect(()=>{ setEmailInput(email || ''); setToken(''); setNewPass(''); setMsg(''); setStage('request'); }, [visible, email]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold mb-3">Reset password</h3>
        {msg && <div className="mb-3 text-sm text-green-700">{msg}</div>}
        {stage === 'request' ? (
          <div className="space-y-3">
            <p className="text-sm text-gray-600">Enter your account email. We'll generate a reset token (demo returns token in response).</p>
            <input value={emailInput} onChange={e=>setEmailInput(e.target.value)} placeholder="your@email.com" className="w-full p-2 border rounded" />
            <div className="flex justify-end gap-2">
              <button className="px-3 py-1 bg-gray-200 rounded" onClick={onClose}>Cancel</button>
              <button className="px-3 py-1 bg-accent text-white rounded" onClick={async ()=>{
                setLoading(true); setMsg('');
                try{
                  const emailRe = /^\S+@\S+\.\S+$/;
                  const clean = (emailInput || '').trim().toLowerCase();
                  if (!emailRe.test(clean)) { setMsg('Please enter a valid email'); setLoading(false); return; }
                  const res = await api.post('/auth/forgot', { email: clean });
                  // Show generic message for privacy; if token returned (demo), prefill it
                  setMsg('If an account exists for that email, a reset token was generated.');
                  if (res.data && res.data.token) {
                    setToken(res.data.token);
                  }
                  // move to confirm stage so user can enter token + new password
                  setStage('confirm');
                }catch(e){
                  console.error(e);
                  setMsg(e?.response?.data?.message || 'Failed to request password reset');
                }
                setLoading(false);
              }}>{loading ? 'Please wait...' : 'Send'}</button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-gray-600">Enter the token you received (demo) and choose a new password.</p>
            <input value={token} onChange={e=>setToken(e.target.value)} placeholder="reset token" className="w-full p-2 border rounded" />
            <input value={newPass} onChange={e=>setNewPass(e.target.value)} placeholder="new password" className="w-full p-2 border rounded" />
            <div className="flex justify-end gap-2">
              <button className="px-3 py-1 bg-gray-200 rounded" onClick={onClose}>Cancel</button>
              <button className="px-3 py-1 bg-accent text-white rounded" onClick={async ()=>{
                setLoading(true); setMsg('');
                try{
                  if (!newPass || newPass.length < 6) { setMsg('Password must be at least 6 characters'); setLoading(false); return; }
                  // send both newPassword and password to be tolerant of backend expecting either
                  const payload = { email: (emailInput||'').trim().toLowerCase(), token: (token||'').trim(), newPassword: newPass, password: newPass };
                  const res = await api.post('/auth/reset', payload);
                  setMsg(res.data?.message || 'Password reset. You can now login.');
                }catch(e){ console.error(e); setMsg(e?.response?.data?.message || 'Failed to reset password'); }
                setLoading(false);
              }}>Set password</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
