import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Check, X, FileText, Settings, Upload, Save, HelpCircle, Eye } from 'lucide-react';
import api from '../../db/api';
import ScorecardView from '../../components/ScorecardView';

export default function ManageTests({ currentUser }) {
  const [tests, setTests] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [mySubjects, setMySubjects] = useState([]);
  
  const [isEditingTest, setIsEditingTest] = useState(false);
  const [editingTestId, setEditingTestId] = useState(null);
  
  const [testForm, setTestForm] = useState({
    title: '',
    description: '',
    subjectId: '',
    duration_minutes: 60,
    deadline: '',
    instructions: 'Please read each question carefully. Marks will be awarded for correct options.',
    status: 'draft',
    groupIds: [],
    pdfUrl: '',
    questions: []
  });

  const [numQuestions, setNumQuestions] = useState(1);

  const loadData = async () => {
    try {
      const allTests = await api.getTests();
      const allGroups = await api.getGroups();
      const allSubjects = await api.getSubjects();
      const user = await api.getCurrentUser();
      
      const assignedGIds = user?.group_ids || [];
      const assignedSIds = user?.subject_ids || [];

      setTests(allTests);
      setMyGroups(allGroups.filter(g => assignedGIds.includes(g.id)));
      setMySubjects(allSubjects.filter(s => assignedSIds.includes(s.id)));

      if (assignedSIds.length > 0 && !testForm.subjectId) {
        setTestForm(prev => ({ ...prev, subjectId: assignedSIds[0] }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addQuestionField = () => {
    setTestForm(prev => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          id: 'temp-' + Math.random().toString(36).substr(2, 9),
          question_text: '',
          question_image: '',
          option_a: '',
          option_a_image: '',
          option_b: '',
          option_b_image: '',
          option_c: '',
          option_c_image: '',
          option_d: '',
          option_d_image: '',
          correct_option: 'A',
          marks: 1
        }
      ]
    }));
  };

  const removeQuestionField = (id) => {
    setTestForm(prev => ({
      ...prev,
      questions: prev.questions.filter(q => q.id !== id)
    }));
  };

  const updateQuestionField = (id, field, value) => {
    setTestForm(prev => ({
      ...prev,
      questions: prev.questions.map(q => q.id === id ? { ...q, [field]: value } : q)
    }));
  };

  const handlePdfUpload = (file) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      alert("PDF is too large. Please select a file under 50MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setTestForm(prev => ({ ...prev, pdfUrl: e.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const generateAnswerKey = () => {
    const questions = [];
    for (let i = 0; i < numQuestions; i++) {
      questions.push({
        id: 'temp-' + Math.random().toString(36).substr(2, 9),
        question_text: '',
        question_image: '',
        option_a: '',
        option_a_image: '',
        option_b: '',
        option_b_image: '',
        option_c: '',
        option_c_image: '',
        option_d: '',
        option_d_image: '',
        correct_option: 'A',
        marks: 1
      });
    }
    setTestForm(prev => ({ ...prev, questions }));
  };

  const toggleTestGroup = (gid) => {
    const list = [...testForm.groupIds];
    if (list.includes(gid)) {
      setTestForm({ ...testForm, groupIds: list.filter(id => id !== gid) });
    } else {
      list.push(gid);
      setTestForm({ ...testForm, groupIds: list });
    }
  };

  const handleSaveTest = async (e) => {
    e.preventDefault();
    if (testForm.groupIds.length === 0) {
      alert("Please assign the test to at least one group.");
      return;
    }
    if (testForm.questions.length === 0) {
      alert("Please add at least one question.");
      return;
    }
    if (!testForm.pdfUrl) {
      alert("Please upload a PDF assessment document.");
      return;
    }

    try {
      const payload = {
        title: testForm.title,
        description: testForm.description,
        subjectId: testForm.subjectId,
        duration_minutes: testForm.duration_minutes,
        deadline: testForm.deadline || null,
        instructions: testForm.instructions,
        status: testForm.status,
        groupIds: testForm.groupIds,
        pdfUrl: testForm.pdfUrl,
        questions: testForm.questions
      };

      if (editingTestId) {
        await api.updateTest(editingTestId, payload);
      } else {
        await api.createTest(payload);
      }

      setIsEditingTest(false);
      resetTestForm();
      loadData();
    } catch (err) {
      console.error(err);
      alert('Failed to save test');
    }
  };

  const handleDeleteTest = async (id) => {
    if (window.confirm('Delete this test permanently?')) {
      try {
        await api.deleteTest(id);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleEditTestClick = (t) => {
    setTestForm({
      title: t.title,
      description: t.description,
      subjectId: t.subject_id,
      duration_minutes: t.duration_minutes,
      deadline: t.deadline ? new Date(t.deadline).toISOString().slice(0, 16) : '',
      instructions: t.instructions,
      status: t.status,
      groupIds: t.group_ids || [],
      pdfUrl: t.pdf_url || '',
      questions: t.questions_json || []
    });
    setEditingTestId(t.id);
    setIsEditingTest(true);
  };

  const resetTestForm = () => {
    setEditingTestId(null);
    setTestForm({
      title: '',
      description: '',
      subjectId: mySubjects[0]?.id || '',
      duration_minutes: 60,
      deadline: '',
      instructions: 'Please read each question carefully.',
      status: 'draft',
      groupIds: [],
      pdfUrl: '',
      questions: []
    });
    setNumQuestions(1);
  };

  return (
    <div style={{ paddingBottom: '60px' }}>
      {!isEditingTest ? (
        <div className="glass-panel" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Examinations Library</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>Create, publish, and evaluate academic assessments.</p>
            </div>
            <button onClick={() => setIsEditingTest(true)} className="btn-gold">
              <Plus size={16} /> Compose New Test
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {tests.map(t => (
              <div key={t.id} style={{
                padding: '20px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-glass)',
                background: 'rgba(255,255,255,0.01)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '20px'
              }}>
                <div style={{ flex: 1, minWidth: '250px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <h4 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>{t.title}</h4>
                    {t.status === 'published' ? (
                      <span className="badge badge-emerald">Published</span>
                    ) : (
                      <span className="badge badge-gray">Draft</span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>{t.description}</p>
                  
                  <div style={{ display: 'flex', gap: '16px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Settings size={12} /> {t.subject_name}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><HelpCircle size={12} /> {t.question_count} Qs</span>
                    <span>⏱ {t.duration_minutes} mins</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => handleEditTestClick(t)} className="btn-secondary" style={{ padding: '8px 12px' }}>
                    <Edit2 size={14} /> Manage
                  </button>
                  <button onClick={() => handleDeleteTest(t.id)} className="btn-danger" style={{ padding: '8px 12px' }}>
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>
            ))}
            {tests.length === 0 && (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No tests exist. Create your first assessment.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>
                {editingTestId ? 'Reconfigure Assessment' : 'Assessment Architect'}
              </h2>
            </div>
            <button onClick={() => { setIsEditingTest(false); resetTestForm(); }} className="btn-secondary">
              <X size={16} /> Discard
            </button>
          </div>

          <form onSubmit={handleSaveTest}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Assessment Title</label>
                <input type="text" value={testForm.title} onChange={e => setTestForm({...testForm, title: e.target.value})} className="glass-input" placeholder="e.g. Midterm Examination" required />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Subject Domain</label>
                <select value={testForm.subjectId} onChange={e => setTestForm({...testForm, subjectId: e.target.value})} className="glass-input" required>
                  {mySubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '30px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Assessment Description</label>
              <textarea value={testForm.description} onChange={e => setTestForm({...testForm, description: e.target.value})} className="glass-input" style={{ height: '80px', resize: 'none' }} placeholder="Brief context for the students" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '30px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Duration (Minutes)</label>
                <input type="number" value={testForm.duration_minutes} onChange={e => setTestForm({...testForm, duration_minutes: Number(e.target.value)})} className="glass-input" min="1" required />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Submission Deadline</label>
                <input type="datetime-local" value={testForm.deadline} onChange={e => setTestForm({...testForm, deadline: e.target.value})} className="glass-input" required />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Visibility Status</label>
                <select value={testForm.status} onChange={e => setTestForm({...testForm, status: e.target.value})} className="glass-input">
                  <option value="draft">Draft (Hidden)</option>
                  <option value="published">Published (Live)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '40px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Assign to Cohorts</label>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                {myGroups.map(g => (
                  <label key={g.id} style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '10px 16px', background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer'
                  }}>
                    <input type="checkbox" checked={testForm.groupIds.includes(g.id)} onChange={() => toggleTestGroup(g.id)} style={{ accentColor: 'var(--accent-gold)' }} />
                    <span style={{ fontSize: '0.85rem' }}>{g.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ padding: '24px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-md)', marginBottom: '40px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <FileText size={20} className="text-gold" /> PDF Assessment Upload
                </h3>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ border: '2px dashed var(--border-glass)', borderRadius: 'var(--radius-md)', padding: '40px 20px', textAlign: 'center', position: 'relative', background: 'rgba(15,23,42,0.4)', transition: 'var(--transition-fast)' }}>
                  <input type="file" id="pdf-upload" accept="application/pdf" onChange={(e) => handlePdfUpload(e.target.files[0])} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--accent-gold-light)', color: 'var(--accent-gold)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                      <Upload size={28} />
                    </div>
                    <strong style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                      {testForm.pdfUrl ? 'PDF Uploaded Successfully! Click to replace.' : 'Click to Upload PDF Assessment'}
                    </strong>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Maximum file size: 50MB</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-end', background: 'var(--bg-dark)', padding: '20px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                      How many questions are in this PDF?
                    </label>
                    <input type="number" value={numQuestions} onChange={(e) => setNumQuestions(Number(e.target.value))} min="1" max="200" className="glass-input" style={{ width: '100%' }} />
                  </div>
                  <button type="button" onClick={generateAnswerKey} className="btn-gold" style={{ padding: '12px 24px', height: '42px' }}>
                    Generate Answer Key
                  </button>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '40px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Answer Key Configuration</h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
                {testForm.questions.map((q, idx) => (
                  <div key={q.id} style={{ padding: '12px', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.01)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--accent-gold)' }}>Q{idx + 1}</span>
                      <button type="button" onClick={() => removeQuestionField(q.id)} className="btn-danger" style={{ padding: '2px 6px' }}>
                        <Trash2 size={12} />
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Answer:</label>
                      <select value={q.correct_option} onChange={(e) => updateQuestionField(q.id, 'correct_option', e.target.value)} className="glass-input" style={{ padding: '4px 8px', height: 'auto', flex: 1 }}>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                      </select>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Marks:</label>
                      <input type="number" value={q.marks} onChange={(e) => updateQuestionField(q.id, 'marks', Number(e.target.value))} className="glass-input" style={{ padding: '4px 8px', height: 'auto', flex: 1 }} min="1" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '14px', justifyContent: 'flex-end', borderTop: '1px solid var(--border-glass)', paddingTop: '24px', marginTop: '16px' }}>
              <button type="button" onClick={() => { setIsEditingTest(false); resetTestForm(); }} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-gold" style={{ padding: '12px 24px' }}>
                <Save size={16} /> Save & Commit Test
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
