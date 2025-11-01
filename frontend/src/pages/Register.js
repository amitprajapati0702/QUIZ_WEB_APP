// frontend/src/pages/Register.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Register({ api }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    // client-side validations
    if (!form.name || !form.email || !form.password) return setError('All fields are required');
    const emailRe = /^\S+@\S+\.\S+$/;
    if (!emailRe.test(form.email)) return setError('Please enter a valid email address');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setLoading(true);
    try {
      await api.post("/auth/register", { name: form.name, email: form.email, password: form.password });
      alert("Registered successfully! Please login.");
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-green-50 p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 overflow-hidden">
        <div className="hidden md:flex flex-col items-center justify-center bg-accent text-white p-0 overflow-hidden relative">
          <video className="absolute inset-0 w-full h-full object-cover" src="/videos/Quiz.mp4" autoPlay muted loop playsInline />
          <div className="absolute inset-0 z-20 flex items-start justify-center p-4 pointer-events-none">
            <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-b from-black/10 to-transparent" />
            <div className="relative z-30 pointer-events-auto text-center px-4 pt-4">
              <h3 className="text-2xl md:text-3xl font-bold mb-1 text-black">Create Account</h3>
              <p className="text-sm md:text-sm text-black/90 mb-3">Join QuizPulse to manage quizzes and view analytics.</p>
              
            </div>
          </div>
        </div>

        <div className="p-8 md:p-12">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Get started</h2>
          <p className="text-sm text-gray-500 mb-6">Create an admin account to begin managing quizzes.</p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 mb-4 rounded">
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-gray-600 mb-2 text-sm">Full name</label>
              <input type="text" name="name" value={form.name} onChange={handleChange} required placeholder="Your full name" className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-200" />
            </div>

            <div>
              <label className="block text-gray-600 mb-2 text-sm">Email</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} required placeholder="you@company.com" className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-200" />
            </div>

            <div>
              <label className="block text-gray-600 mb-2 text-sm">Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} name="password" value={form.password} onChange={handleChange} required placeholder="Create a password" className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-200" />
                <button type="button" onClick={()=>setShowPassword(s=>!s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-gray-500">{showPassword ? 'Hide' : 'Show'}</button>
              </div>
            </div>

            <div>
              <label className="block text-gray-600 mb-2 text-sm">Confirm password</label>
              <input type={showPassword ? 'text' : 'password'} name="confirm" value={form.confirm} onChange={handleChange} required placeholder="Repeat your password" className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-200" />
            </div>

            <button type="submit" disabled={loading} className={`${loading ? 'bg-accent/60 cursor-not-allowed' : 'bg-accent hover:bg-accent-dark'} w-full py-3 text-white font-semibold rounded-lg transition`}>{loading ? 'Creating...' : 'Create account'}</button>
          </form>

          <p className="mt-6 text-center text-gray-500 text-sm">Already registered? <span className="text-green-600 hover:underline cursor-pointer" onClick={() => navigate('/login')}>Sign in</span></p>
        </div>
      </div>
    </div>
  );
}
