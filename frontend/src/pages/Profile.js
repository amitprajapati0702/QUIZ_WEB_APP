// frontend/src/pages/Profile.js
import React, { useState, useEffect } from "react";

// eslint-disable-next-line no-undef
export default function Profile({ api, onProfileUpdate }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");

  useEffect(() => {
    if (profile) setNameInput(profile.name || '');
  }, [profile]);
  useEffect(() => {
    if (profile) setEmailInput(profile.email || '');
  }, [profile]);

  useEffect(() => {
    let mounted = true;
    api
      .get("/profile")
      .then((r) => {
        if (mounted) {
          setProfile(r.data);
          setLoading(false);
        }
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
    return () => (mounted = false);
  }, [api]);

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 text-lg animate-pulse">Loading profile...</div>
      </div>
    );

  if (!profile)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-red-500 text-lg">Failed to load profile</div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="p-6 md:p-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="flex items-center gap-4">
              <div className="w-28 h-28 rounded-full flex items-center justify-center text-3xl font-bold text-white" style={{ background: 'linear-gradient(135deg,#6366f1,#ec4899)' }}>
                {profile.name ? String(profile.name)[0].toUpperCase() : 'U'}
              </div>
              <div>
                <div className="text-sm text-gray-500">Welcome back</div>
                <div className="text-2xl font-extrabold text-gray-800">{profile.name || 'User'}</div>
                <div className="text-sm text-gray-500 mt-1">{profile.email}</div>
              </div>
            </div>

            <div className="md:col-span-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg text-center">
                  <div className="text-sm text-gray-500">Quizzes Taken</div>
                  <div className="text-xl font-bold text-gray-800">—</div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg text-center">
                  <div className="text-sm text-gray-500">Best Score</div>
                  <div className="text-xl font-bold text-gray-800">—</div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg text-center">
                  <div className="text-sm text-gray-500">Member Since</div>
                  <div className="text-xl font-bold text-gray-800">{new Date(profile.createdAt).toLocaleDateString()}</div>
                </div>
              </div>

              <div className="mt-6">
                {!editing ? (
                  <div className="flex items-center gap-3">
                    <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md shadow" onClick={() => { setEditing(true); setNameInput(profile.name || ''); setEmailInput(profile.email || ''); }}>
                      Edit Profile
                    </button>
                    <button className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-md" onClick={async ()=>{
                      try { await api.post('/auth/refresh'); alert('Token refreshed'); } catch(e){ alert('Refresh failed'); }
                    }}>Refresh Token</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input className="w-full px-3 py-2 border rounded" value={nameInput} onChange={e => setNameInput(e.target.value)} placeholder="Name" />
                    <input className="w-full px-3 py-2 border rounded" value={emailInput} onChange={e => setEmailInput(e.target.value)} placeholder="Email" />
                    <div className="sm:col-span-2 flex items-center gap-3">
                      <button className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md shadow" onClick={async () => {
                        try {
                          const res = await api.put('/profile', { name: nameInput, email: emailInput });
                          const newProfile = { ...profile, name: res.data.user.name, email: res.data.user.email };
                          setProfile(newProfile);
                          if (typeof onProfileUpdate === 'function') onProfileUpdate(newProfile);
                          setEditing(false);
                        } catch (err) { console.error(err); alert(err?.response?.data?.message || 'Update failed'); }
                      }}>Save Changes</button>
                      <button className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-md" onClick={() => setEditing(false)}>Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
