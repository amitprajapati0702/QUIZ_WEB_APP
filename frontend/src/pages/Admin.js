import React, { useEffect, useState } from 'react';

export default function Admin({ api }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newQuiz, setNewQuiz] = useState({ title: '', language: '', durationSeconds: 1200, questionsJson: '' });
  const [error, setError] = useState(null);

  // load(initial = false) -> show global loading only on initial mount
  const load = async (initial = false) => {
    if (initial) setLoading(true);
    setError(null);
    try {
      const res = await api.get('/admin/quizzes');
      setQuizzes(res.data || []);
    } catch (e) { console.error(e); setError(e?.response?.data?.message || e.message || 'Failed to load quizzes'); }
    if (initial) setLoading(false);
  };

  useEffect(() => { load(true); }, []);

  const handleCreate = async () => {
    try {
      let questions = [];
      try { questions = JSON.parse(newQuiz.questionsJson || '[]'); } catch (pe) { throw new Error('Invalid questions JSON'); }
      if (!newQuiz.title || !newQuiz.language || !Array.isArray(questions) || questions.length === 0) throw new Error('Title, language and non-empty questions are required');
      const payload = { title: newQuiz.title, language: newQuiz.language, durationSeconds: Number(newQuiz.durationSeconds) || 1200, questions };
      await api.post('/admin/quizzes', payload);
      setNewQuiz({ title: '', language: '', durationSeconds: 1200, questionsJson: '' });
      load();
    } catch (e) { console.error(e); alert(e?.message || 'Failed to create quiz'); }
  };

  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [importMeta, setImportMeta] = useState({ title: '', language: '', durationSeconds: 1200 });
  const [editingQuizId, setEditingQuizId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [expandedQuizId, setExpandedQuizId] = useState(null);
  const [expandedQuiz, setExpandedQuiz] = useState(null); // full quiz with questions
  const [questionEdit, setQuestionEdit] = useState({ index: -1, data: null });

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setUploadResult(null);
    try {
      const form = new FormData();
      form.append('file', file);
      // optional fields: title, language, durationSeconds
      if (importMeta.title) form.append('title', importMeta.title);
      if (importMeta.language) form.append('language', importMeta.language);
      if (importMeta.durationSeconds) form.append('durationSeconds', importMeta.durationSeconds);
      const res = await api.post('/admin/quizzes/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      setUploadResult({ ok: true, data: res.data });
      load();
    } catch (e) {
      console.error(e);
      setUploadResult({ ok: false, error: e?.response?.data?.message || e.message || 'Upload failed' });
    } finally { setUploading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this quiz?')) return;
    try { await api.delete(`/admin/quizzes/${id}`); load(); } catch (e) { console.error(e); alert('Failed to delete'); }
  };

  const loadQuizDetails = async (quizId) => {
    if (!quizId) { setExpandedQuizId(null); setExpandedQuiz(null); return; }
    try {
      const res = await api.get(`/admin/quizzes/${quizId}`);
      setExpandedQuizId(quizId);
      setExpandedQuiz(res.data);
      setQuestionEdit({ index: -1, data: null });
    } catch (e) { console.error(e); alert('Failed to load quiz details'); }
  };

  const handleAddQuestion = async (quizId, payload) => {
    try {
      await api.post(`/admin/quizzes/${quizId}/questions`, payload);
      await load();
      await loadQuizDetails(quizId);
    } catch (e) { console.error(e); alert(e?.response?.data?.message || 'Failed to add question'); }
  };

  const handleUpdateQuestion = async (quizId, qIndex, payload) => {
    try {
      await api.patch(`/admin/quizzes/${quizId}/questions/${qIndex}`, payload);
      await load();
      await loadQuizDetails(quizId);
    } catch (e) { console.error(e); alert(e?.response?.data?.message || 'Failed to update question'); }
  };

  const handleDeleteQuestion = async (quizId, qIndex) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      await api.delete(`/admin/quizzes/${quizId}/questions/${qIndex}`);
      await load();
      await loadQuizDetails(quizId);
    } catch (e) { console.error(e); alert(e?.response?.data?.message || 'Failed to delete question'); }
  };

  const downloadCSV = async () => {
    try {
      const res = await api.get('/admin/attempts/download', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url; a.download = 'attempts.csv'; document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { console.error(e); alert(e?.response?.data?.message || 'Failed to download CSV'); }
  };

  if (loading) return <div className="p-6">Loading admin...</div>;

  if (error) return <div className="p-6 text-red-600">Admin error: {error}</div>;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow p-6 mb-6 flex items-center gap-6">
          <img src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=120&q=60" alt="admin" className="w-24 h-24 rounded-md object-cover" />
          <div>
            <h1 className="text-2xl font-bold">Admin Console</h1>
            <p className="text-gray-500">Manage quizzes, import content, and download attempts.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="text-lg font-semibold mb-3">Quizzes</h2>
            <div className="space-y-2">
              {quizzes.length === 0 ? <div>No quizzes</div> : (
                <ul className="space-y-2">
                  {quizzes.map(q => (
                      <li key={q._id} className="p-2 bg-gray-50 rounded">
                        <div className="flex justify-between items-center">
                          <div>
                            <div className="font-medium">
                              {editingQuizId === q._id ? (
                                <input className="p-1 border rounded" value={editingTitle} onChange={e=>setEditingTitle(e.target.value)} />
                              ) : (
                                <>{q.title} <span className="text-sm text-gray-500">({q.language})</span></>
                              )}
                            </div>
                            <div className="text-sm text-gray-600">Questions: {q.questions?.length || 0}</div>
                          </div>
                          <div>
                            {editingQuizId === q._id ? (
                                <>
                                <button onClick={async ()=>{
                                  try{
                                    await api.patch(`/admin/quizzes/${q._id}`, { title: editingTitle });
                                    setEditingQuizId(null); setEditingTitle(''); load();
                                  }catch(e){ console.error(e); alert('Failed to update'); }
                                }} className="text-sm px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded-md mr-2 shadow-sm">Save</button>
                                <button onClick={()=>{ setEditingQuizId(null); setEditingTitle(''); }} className="text-sm px-3 py-1 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md shadow-sm">Cancel</button>
                              </>
                            ) : (
                              <div className="flex items-center gap-2">
                                <button onClick={()=>{ setEditingQuizId(q._id); setEditingTitle(q.title || ''); }} className="text-sm px-3 py-1 bg-yellow-500 hover:bg-yellow-600 text-white rounded-md shadow-sm">Edit</button>
                                <button onClick={() => handleDelete(q._id)} className="text-sm px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md shadow-sm">Delete</button>
                                <button onClick={() => loadQuizDetails(q._id)} className="text-sm px-1 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm">Manage Questions</button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Expanded quiz details with question management */}
                        {expandedQuizId === q._id && expandedQuiz && (
                          <div className="mt-3 p-3 bg-white border rounded">
                            <h3 className="font-semibold mb-2">{expandedQuiz.title} — Questions</h3>
                            <ol className="space-y-2">
                              {(expandedQuiz.questions || []).map((quest, idx) => (
                                <li key={idx} className="p-2 border rounded">
                                  <div className="flex justify-between">
                                    <div>
                                      <div className="font-medium">Q{idx+1}: {quest.questionText}</div>
                                      <div className="text-sm text-gray-600">Options: {quest.options?.join(' | ')}</div>
                                    </div>
                                    <div className="space-x-2">
                                      <button onClick={() => setQuestionEdit({ index: idx, data: { ...quest } })} className="px-2 py-1 bg-yellow-400 text-white rounded">Edit</button>
                                      <button onClick={() => handleDeleteQuestion(q._id, idx)} className="px-2 py-1 bg-red-600 text-white rounded">Delete</button>
                                    </div>
                                  </div>
                                  {questionEdit.index === idx && (
                                    <QuestionEditor
                                      initial={questionEdit.data}
                                      onCancel={() => setQuestionEdit({ index: -1, data: null })}
                                      onSave={async (payload) => { await handleUpdateQuestion(q._id, idx, payload); setQuestionEdit({ index: -1, data: null }); }}
                                    />
                                  )}
                                </li>
                              ))}
                            </ol>

                            <div className="mt-3">
                              <h4 className="font-medium mb-2">Add new question</h4>
                              <QuestionEditor
                                initial={{ questionText: '', options: ['', ''], correctIndex: 0 }}
                                onCancel={() => {}}
                                onSave={async (payload) => { await handleAddQuestion(q._id, payload); }}
                              />
                            </div>
                          </div>
                        )}
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="text-lg font-semibold mb-3">Create Quiz</h2>
              <div className="grid grid-cols-1 gap-3">
                <input className="p-2 border rounded" placeholder="Title" value={newQuiz.title} onChange={e=>setNewQuiz({...newQuiz, title:e.target.value})} />
                {/* language selector with common options to ensure consistent icon mapping */}
                <div className="flex gap-2">
                  <select className="p-2 border rounded flex-1" onChange={e=>setNewQuiz({...newQuiz, language: e.target.value})} value={newQuiz.language}>
                    <option value="">Select language (or type below)</option>
                    <option>JavaScript</option>
                    <option>TypeScript</option>
                    <option>Python</option>
                    <option>Java</option>
                    <option>C++</option>
                    <option>C#</option>
                    <option>Go</option>
                    <option>Ruby</option>
                    <option>PHP</option>
                    <option>HTML5</option>
                    <option>CSS3</option>
                    <option>NodeJS</option>
                    <option>React</option>
                    <option>Vue.js</option>
                  </select>
                  <input className="p-2 border rounded flex-1" placeholder="Or enter custom language" value={newQuiz.language} onChange={e=>setNewQuiz({...newQuiz, language:e.target.value})} />
                </div>
                <input className="p-2 border rounded" placeholder="Duration seconds" value={newQuiz.durationSeconds} onChange={e=>setNewQuiz({...newQuiz, durationSeconds:e.target.value})} />
                <textarea className="p-2 border rounded" rows={6} placeholder='Questions JSON — array of {"questionText":...,"options":[...],"correctIndex":0}' value={newQuiz.questionsJson} onChange={e=>setNewQuiz({...newQuiz, questionsJson:e.target.value})} />
                <div className="text-right"><button onClick={handleCreate} className="px-4 py-2 bg-green-600 text-white rounded">Create Quiz</button></div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="text-lg font-semibold mb-3">Import Quiz (CSV / XLSX)</h2>
              <div className="grid grid-cols-1 gap-3">
                <input className="p-2 border rounded" placeholder="Import Title (optional)" value={importMeta.title} onChange={e=>setImportMeta({...importMeta, title: e.target.value})} />
                <input className="p-2 border rounded" placeholder="Import Language (optional)" value={importMeta.language} onChange={e=>setImportMeta({...importMeta, language: e.target.value})} />
                <input className="p-2 border rounded" placeholder="Duration seconds" value={importMeta.durationSeconds} onChange={e=>setImportMeta({...importMeta, durationSeconds: e.target.value})} />
                <input type="file" accept=".csv,.xls,.xlsx" onChange={e => handleFileUpload(e.target.files && e.target.files[0])} />
                {uploading && <div className="text-sm text-gray-600">Uploading...</div>}
                {uploadResult && uploadResult.ok && <div className="text-sm text-green-600">Imported {uploadResult.data?.questionCount || '?'} questions (quizId: {uploadResult.data?.quizId})</div>}
                {uploadResult && !uploadResult.ok && <div className="text-sm text-red-600">Upload error: {uploadResult.error}</div>}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="text-lg font-semibold mb-3">Attempts</h2>
              <div>
                <button onClick={downloadCSV} className="px-3 py-1 bg-blue-600 text-white rounded">Download Attempts CSV</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuestionEditor({ initial, onSave, onCancel }) {
  const [questionText, setQuestionText] = useState(initial.questionText || '');
  const [options, setOptions] = useState(Array.isArray(initial.options) ? initial.options.slice() : ['','']);
  const [correctIndex, setCorrectIndex] = useState(typeof initial.correctIndex === 'number' ? initial.correctIndex : 0);

  useEffect(() => {
    setQuestionText(initial.questionText || '');
    setOptions(Array.isArray(initial.options) ? initial.options.slice() : ['','']);
    setCorrectIndex(typeof initial.correctIndex === 'number' ? initial.correctIndex : 0);
  }, [initial]);

  const updateOption = (idx, val) => {
    const copy = options.slice(); copy[idx] = val; setOptions(copy);
  };
  const addOption = () => setOptions(prev => [...prev, '']);
  const removeOption = (idx) => setOptions(prev => prev.filter((_,i)=>i!==idx));

  const handleSave = () => {
    try {
      if (!questionText || options.filter(Boolean).length < 2) return alert('Provide question text and at least 2 options');
      if (correctIndex < 0 || correctIndex >= options.length) return alert('Correct index out of range');
      const payload = { questionText, options, correctIndex: Number(correctIndex) };
      onSave(payload);
    } catch (e) { console.error(e); alert('Failed to save question'); }
  };

  return (
    <div className="mt-2 p-2 bg-gray-50 rounded">
      <input className="w-full p-2 border rounded mb-2" placeholder="Question text" value={questionText} onChange={e=>setQuestionText(e.target.value)} />
      <div className="space-y-2">
        {options.map((opt, idx) => (
          <div key={idx} className="flex gap-2 items-center">
            <input className="flex-1 p-2 border rounded" value={opt} onChange={e=>updateOption(idx, e.target.value)} />
            <button onClick={()=>removeOption(idx)} className="px-2 py-1 bg-red-500 text-white rounded" disabled={options.length<=2}>Del</button>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <button onClick={addOption} className="px-3 py-1 bg-blue-600 text-white rounded">Add Option</button>
          <label className="text-sm">Correct index:</label>
          <input type="number" min={0} max={Math.max(0, options.length-1)} value={correctIndex} onChange={e=>setCorrectIndex(Number(e.target.value))} className="w-20 p-1 border rounded" />
        </div>
      </div>
      <div className="mt-2 text-right">
        <button onClick={handleSave} className="px-3 py-1 bg-green-600 text-white rounded mr-2">Save</button>
        <button onClick={onCancel} className="px-3 py-1 bg-gray-300 text-black rounded">Cancel</button>
      </div>
    </div>
  );
}
