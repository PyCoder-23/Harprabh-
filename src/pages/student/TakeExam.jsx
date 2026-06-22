import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Award, Clock, Play, AlertCircle, ChevronLeft, ChevronRight, CheckCircle, Flag } from 'lucide-react';
import api from '../../db/api';

export default function TakeExam({ currentUser }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [activeExam, setActiveExam] = useState(null);
  const [examQuestions, setExamQuestions] = useState([]);

  const [instructionMode, setInstructionMode] = useState(true);
  const [examMode, setExamMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const [showSubmitWarning, setShowSubmitWarning] = useState(false);
  const [showFullscreenWarning, setShowFullscreenWarning] = useState(false);

  const [examAnswers, setExamAnswers] = useState({});
  const [examTimings, setExamTimings] = useState({});
  const [markedForReview, setMarkedForReview] = useState([]);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [examStartTime, setExamStartTime] = useState(null);

  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef(null);
  const activeQuestionIdxRef = useRef(0);

  const webcamRecorderRef = useRef(null);
  const screenRecorderRef = useRef(null);
  const webcamStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const uploadPromisesRef = useRef([]);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    activeQuestionIdxRef.current = activeQuestionIdx;
  }, [activeQuestionIdx]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && examMode) {
        setShowFullscreenWarning(true);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [examMode]);

  useEffect(() => {
    const loadTest = async () => {
      try {
        const fullTest = await api.getTestById(id);

        // Prevent re-taking
        const mySubmissions = await api.getSubmissions();
        const alreadyDone = mySubmissions.some(s => s.test_id === id);
        if (alreadyDone) {
          alert('You have already submitted this assessment.');
          navigate('/student/exams');
          return;
        }

        if (new Date(fullTest.deadline) < new Date()) {
          alert('The deadline for this assessment has already passed.');
          navigate('/student/exams');
          return;
        }

        setActiveExam(fullTest);
        setExamQuestions(fullTest.questions || []);

        const draftKey = `hgp_exam_draft_${currentUser.id}_${id}`;
        const savedDraft = localStorage.getItem(draftKey);

        const draftTimeKey = `hgp_exam_time_draft_${currentUser.id}_${id}`;
        const savedTimeDraft = localStorage.getItem(draftTimeKey);

        const draftReviewKey = `hgp_exam_review_draft_${currentUser.id}_${id}`;
        const savedReviewDraft = localStorage.getItem(draftReviewKey);

        if (savedDraft) setExamAnswers(JSON.parse(savedDraft));
        if (savedTimeDraft) setExamTimings(JSON.parse(savedTimeDraft));
        if (savedReviewDraft) setMarkedForReview(JSON.parse(savedReviewDraft));

        setLoading(false);
      } catch (err) {
        console.error(err);
        alert('Failed to load assessment.');
        navigate('/student/exams');
      }
    };
    loadTest();
  }, [id, navigate, currentUser]);

  useEffect(() => {
    if (examMode && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleAutoSubmitExam();
            return 0;
          }
          return prev - 1;
        });

        setExamTimings(prev => {
          if (!examQuestions || examQuestions.length === 0) return prev;
          const currentQ = examQuestions[activeQuestionIdxRef.current];
          if (!currentQ) return prev;

          const newTimings = {
            ...prev,
            [currentQ.id]: (prev[currentQ.id] || 0) + 1
          };

          if (activeExam) {
            const draftTimeKey = `hgp_exam_time_draft_${currentUser.id}_${activeExam.id}`;
            localStorage.setItem(draftTimeKey, JSON.stringify(newTimings));
          }

          return newTimings;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [examMode, timeLeft, examQuestions, activeExam, currentUser]);

  const startRecordings = async () => {
    try {
      const webcamStream = await navigator.mediaDevices.getUserMedia({
        video: { frameRate: 6, width: 640, height: 480 }
      });
      webcamStreamRef.current = webcamStream;

      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'monitor', frameRate: 6 }
      });

      const track = screenStream.getVideoTracks()[0];
      const settings = track.getSettings();
      if (settings.displaySurface !== 'monitor') {
        track.stop();
        webcamStream.getTracks().forEach(t => t.stop());
        throw new Error('You must share your "Entire Screen" to proceed.');
      }
      screenStreamRef.current = screenStream;

      webcamRecorderRef.current = new MediaRecorder(webcamStream, { mimeType: 'video/webm' });
      screenRecorderRef.current = new MediaRecorder(screenStream, { mimeType: 'video/webm' });

      let sequence = 0;
      const onDataAvailable = (type) => (e) => {
        if (e.data && e.data.size > 0) {
          const formData = new FormData();
          formData.append('testId', activeExam.id);
          formData.append('type', type);
          formData.append('sequence', sequence++);
          formData.append('video', e.data);
          const uploadPromise = api.uploadRecordingSegment(formData).catch(err => console.error('Upload Error:', err));
          uploadPromisesRef.current.push(uploadPromise);
        }
      };

      webcamRecorderRef.current.ondataavailable = onDataAvailable('webcam');
      screenRecorderRef.current.ondataavailable = onDataAvailable('screen');

      webcamRecorderRef.current.start(5000);
      screenRecorderRef.current.start(5000);

      return true;
    } catch (err) {
      alert('Permission Error: ' + err.message);
      return false;
    }
  };
  const handleStartExamTimer = async () => {
    const permissionsGranted = await startRecordings();
    if (!permissionsGranted) return;

    setExamStartTime(new Date().toISOString());
    setTimeLeft(activeExam.duration_minutes * 60);
    setInstructionMode(false);
    setExamMode(true);

    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch((err) => console.log(err));
    }
  };

  const exitFullscreen = () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(err => console.log(err));
    }
  };

  const handleSelectOption = (questionId, option) => {
    const newAnswers = { ...examAnswers, [questionId]: option };
    setExamAnswers(newAnswers);
    const draftKey = `hgp_exam_draft_${currentUser.id}_${activeExam.id}`;
    localStorage.setItem(draftKey, JSON.stringify(newAnswers));
  };

  const toggleMarkForReview = (questionId) => {
    setMarkedForReview(prev => {
      const newReview = prev.includes(questionId) ? prev.filter(id => id !== questionId) : [...prev, questionId];
      if (activeExam) {
        const draftReviewKey = `hgp_exam_review_draft_${currentUser.id}_${activeExam.id}`;
        localStorage.setItem(draftReviewKey, JSON.stringify(newReview));
      }
      return newReview;
    });
  };

  const handleManualSubmitExam = () => {
    setShowSubmitWarning(true);
  };

  const confirmManualSubmit = () => {
    setShowSubmitWarning(false);
    exitFullscreen();
    submitExamAttempt(false);
  };

  const returnToFullscreen = () => {
    setShowFullscreenWarning(false);
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch((err) => console.log(err));
    }
  };

  const submitFromFullscreenWarning = () => {
    setShowFullscreenWarning(false);
    submitExamAttempt(false);
  };

  const handleAutoSubmitExam = () => {
    alert('Time limit expired! Your answers are being graded automatically.');
    exitFullscreen();
    submitExamAttempt(true);
  };

  const stopRecordings = async () => {
    // 1. Stop recorders to trigger final dataavailable events
    if (webcamRecorderRef.current && webcamRecorderRef.current.state !== 'inactive') {
      webcamRecorderRef.current.stop();
    }
    if (screenRecorderRef.current && screenRecorderRef.current.state !== 'inactive') {
      screenRecorderRef.current.stop();
    }

    // 2. Wait a moment for events to queue and start uploading
    await new Promise(resolve => setTimeout(resolve, 500));

    // 3. Await all tracked upload promises
    if (uploadPromisesRef.current.length > 0) {
      await Promise.allSettled(uploadPromisesRef.current);
    }

    // 4. Safely kill the tracks
    if (webcamStreamRef.current) webcamStreamRef.current.getTracks().forEach(t => t.stop());
    if (screenStreamRef.current) screenStreamRef.current.getTracks().forEach(t => t.stop());
  };

  const submitExamAttempt = async (isAutoSubmitted = false) => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    if (timerRef.current) clearInterval(timerRef.current);

    // We must wait for the final uploads to finish before hitting /process
    await stopRecordings();

    try {
      const submission = await api.submitTestAttempt({
        testId: activeExam.id,
        answers: examAnswers,
        startedAt: examStartTime,
        isAutoSubmitted,
        timings: examTimings
      });

      await api.processRecordings(activeExam.id, submission.id || submission._id).catch(err => console.log('Process error:', err));

      const draftKey = `hgp_exam_draft_${currentUser.id}_${activeExam.id}`;
      const draftTimeKey = `hgp_exam_time_draft_${currentUser.id}_${activeExam.id}`;
      const draftReviewKey = `hgp_exam_review_draft_${currentUser.id}_${activeExam.id}`;
      localStorage.removeItem(draftKey);
      localStorage.removeItem(draftTimeKey);
      localStorage.removeItem(draftReviewKey);

      navigate(`/student/results/${submission.id || submission._id}`);
    } catch (error) {
      console.error(error);
      alert('Failed to submit exam attempt.');
      navigate('/student/dashboard');
    }
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>Loading Assessment Environment...</div>;
  }

  return (
    <>
      {instructionMode && activeExam && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'var(--bg-primary)', color: 'var(--text-primary)',
          zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center',
          padding: '20px', overflowY: 'auto'
        }}>
          <div className="glass-panel" style={{ maxWidth: '800px', width: '100%', padding: '40px', display: 'flex', flexDirection: 'column', gap: '30px', borderTop: '4px solid var(--accent-gold)' }}>
            <div style={{ textAlign: 'center' }}>
              <Award size={48} className="text-gold" style={{ margin: '0 auto 16px auto' }} />
              <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '0 0 10px 0' }}>{activeExam.title}</h2>
              <span className="badge badge-blue" style={{ fontSize: '0.9rem' }}>{activeExam.subject_name}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', borderTop: '1px solid var(--border-glass)', borderBottom: '1px solid var(--border-glass)', padding: '20px 0' }}>
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>Total Questions</span>
                <strong style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>{examQuestions.length}</strong>
              </div>
              <div style={{ textAlign: 'center', borderLeft: '1px solid var(--border-glass)', borderRight: '1px solid var(--border-glass)' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>Duration</span>
                <strong style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>{activeExam.duration_minutes} Mins</strong>
              </div>
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block' }}>Total Marks</span>
                <strong style={{ fontSize: '1.25rem', color: 'var(--text-primary)' }}>{examQuestions.reduce((sum, q) => sum + (q.marks || 1), 0)}</strong>
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={18} className="text-gold" /> Assessment Instructions
              </h3>
              <ul style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '12px', paddingLeft: '20px' }}>
                <li>The timer starts immediately after clicking "Start Assessment" and cannot be paused.</li>
                <li>Do not refresh or close the browser window, or your auto-saved progress may be disrupted.</li>
                <li>You can navigate between questions using the "Previous" and "Next" buttons, or click directly on the Question Sheet numbers.</li>
                <li>Use the <strong>"Mark for Review"</strong> feature if you are unsure about an answer and wish to revisit it later. Marked questions will be highlighted in <span style={{ color: 'var(--accent-purple)', fontWeight: 600 }}>Purple</span> on the Question Sheet.</li>
                <li style={{ color: '#ff3535', fontWeight: 600 }}>You are strictly prohibited from exiting fullscreen mode during the exam. Attempting to leave fullscreen will result in a warning, and if not resolved immediately, your exam will be automatically terminated.</li>
                <li style={{ color: '#ff3535', fontWeight: 600 }}><strong>Proctoring is Enabled:</strong> You must grant access to your Webcam and share your <strong>"Entire Screen"</strong> when starting. Sharing a specific window or tab will not be accepted and the exam will not start. Both feeds will be recorded for the duration of the assessment.</li>
                <li>Your responses are automatically submitted when the timer reaches 00:00.</li>
              </ul>
            </div>

            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '10px' }}>
              <button onClick={() => navigate('/student/exams')} className="btn-secondary" style={{ padding: '16px 30px', fontSize: '1.1rem' }}>
                Go Back
              </button>
              <button onClick={handleStartExamTimer} className="btn-gold" style={{ padding: '16px 40px', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 0 20px rgba(234, 179, 8, 0.3)' }}>
                <Play size={20} /> Start Assessment
              </button>
            </div>
          </div>
        </div>
      )}

      {examMode && activeExam && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'var(--bg-primary)', color: 'var(--text-primary)',
          zIndex: 1000, display: 'grid', gridTemplateRows: '70px 1fr 80px',
          padding: '0 20px', overflow: 'hidden'
        }}>
          <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-glass)', padding: '10px 20px' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>{activeExam.title}</h2>
              <span className="badge badge-gold" style={{ fontSize: '0.7rem', marginTop: '4px' }}>Subject: {activeExam.subject_name}</span>
            </div>

            <div style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              background: timeLeft < 300 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255, 255, 255, 0.03)',
              border: timeLeft < 300 ? '1px solid var(--accent-red)' : '1px solid var(--border-glass)',
              borderRadius: 'var(--radius-full)', padding: '8px 20px',
              boxShadow: timeLeft < 300 ? '0 0 10px rgba(239, 68, 68, 0.2)' : 'none'
            }}>
              <Clock size={16} className={timeLeft < 300 ? 'text-red animate-pulse-glow' : 'text-gold'} />
              <strong style={{ fontFamily: 'monospace', fontSize: '1.25rem', color: timeLeft < 300 ? '#fca5a5' : 'var(--text-primary)' }}>
                {formatTime(timeLeft)}
              </strong>
            </div>
          </header>

          {examQuestions && examQuestions.length > 0 ? (
            <main style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '0', height: '100%', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: '100%', background: '#fff' }}>
                {activeExam.pdfUrl ? (
                  <embed src={activeExam.pdfUrl} width="100%" height="100%" type="application/pdf" />
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#000' }}>No PDF attached to this test.</div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', background: 'var(--bg-secondary)', borderLeft: '1px solid var(--border-glass)' }}>
                <div style={{ padding: '20px', borderBottom: '1px solid var(--border-glass)' }}>
                  <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>Question Sheet</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', marginBottom: '10px' }}>
                    {examQuestions.map((q, idx) => {
                      const isAnswered = !!examAnswers[q.id];
                      const isMarked = markedForReview.includes(q.id);
                      const isActive = idx === activeQuestionIdx;

                      let bgColor = 'rgba(255, 255, 255, 0.02)', borderColor = 'var(--border-glass)', textColor = 'var(--text-secondary)';
                      if (isActive) { bgColor = 'var(--accent-gold-light)'; borderColor = 'var(--accent-gold)'; textColor = 'var(--accent-gold)'; }
                      else if (isMarked) { bgColor = 'rgba(168, 85, 247, 0.15)'; borderColor = 'var(--accent-purple)'; textColor = 'var(--accent-purple)'; }
                      else if (isAnswered) { bgColor = 'var(--accent-emerald-light)'; borderColor = 'rgba(16, 185, 129, 0.4)'; textColor = 'var(--accent-emerald)'; }

                      return (
                        <button key={q.id} onClick={() => setActiveQuestionIdx(idx)} style={{ height: '36px', borderRadius: 'var(--radius-sm)', border: `2px solid ${borderColor}`, background: bgColor, color: textColor, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', transition: 'var(--transition-fast)', position: 'relative' }}>
                          {idx + 1}
                          {isMarked && !isActive && <Flag size={10} style={{ position: 'absolute', top: '2px', right: '2px' }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ padding: '20px', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <span className="badge badge-gold" style={{ fontSize: '0.9rem' }}>Question {activeQuestionIdx + 1}</span>
                    <span className="badge badge-gray">{examQuestions[activeQuestionIdx]?.marks || 1} Mark</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {['A', 'B', 'C', 'D'].map(opt => {
                      const isSelected = examAnswers[examQuestions[activeQuestionIdx]?.id] === opt;
                      return (
                        <button key={opt} onClick={() => handleSelectOption(examQuestions[activeQuestionIdx]?.id, opt)} style={{ textAlign: 'left', padding: '20px', borderRadius: 'var(--radius-md)', border: isSelected ? '2px solid var(--accent-gold)' : '1px solid var(--border-glass)', background: isSelected ? 'var(--accent-gold-light)' : 'rgba(255, 255, 255, 0.02)', color: isSelected ? 'var(--accent-gold)' : 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '16px', transition: 'var(--transition-fast)', boxShadow: isSelected ? '0 4px 12px rgba(234, 179, 8, 0.15)' : 'none' }}>
                          <span style={{ width: '32px', height: '32px', borderRadius: '50%', border: '2px solid', borderColor: isSelected ? 'var(--accent-gold)' : 'var(--border-glass)', background: isSelected ? 'var(--accent-gold)' : 'transparent', color: isSelected ? '#0b0f19' : 'var(--text-secondary)', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 800, fontSize: '1rem', flexShrink: 0 }}>{opt}</span>
                          Option {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </main>
          ) : (
            <main style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: '20px' }}>
              <AlertCircle size={48} className="text-red" />
              <h3 style={{ fontSize: '1.5rem', fontWeight: 600 }}>No Questions Found</h3>
              <p style={{ color: 'var(--text-secondary)' }}>The educator has not added any questions to this assessment.</p>
            </main>
          )}

          <footer style={{ borderTop: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 40px' }}>
            <div style={{ display: 'flex', gap: '14px' }}>
              <button onClick={() => setActiveQuestionIdx(prev => Math.max(0, prev - 1))} disabled={activeQuestionIdx === 0} className="btn-secondary">
                <ChevronLeft size={16} /> Previous
              </button>
              <button onClick={() => setActiveQuestionIdx(prev => Math.min(examQuestions.length - 1, prev + 1))} disabled={activeQuestionIdx === examQuestions.length - 1} className="btn-secondary">
                Next <ChevronRight size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: '14px' }}>
              {examQuestions.length > 0 && (
                <button onClick={() => toggleMarkForReview(examQuestions[activeQuestionIdx]?.id)} className="btn-secondary" style={{ borderColor: 'rgba(168, 85, 247, 0.3)', color: 'var(--accent-purple)' }}>
                  <Flag size={16} /> {markedForReview.includes(examQuestions[activeQuestionIdx]?.id) ? 'Unmark Review' : 'Mark for Review'}
                </button>
              )}
              <button onClick={handleManualSubmitExam} className="btn-gold" style={{ padding: '10px 30px' }}>
                <CheckCircle size={16} /> Submit Assessment
              </button>
            </div>
          </footer>
        </div>
      )}

      {showSubmitWarning && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
          zIndex: 9999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}>
          <div className="glass-panel" style={{ maxWidth: '500px', width: '100%', padding: '30px', textAlign: 'center', borderTop: '4px solid var(--accent-gold)' }}>
            <AlertCircle size={48} className="text-gold" style={{ margin: '0 auto 16px auto' }} />
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '10px' }}>Submit Assessment?</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '30px', lineHeight: '1.6' }}>
              Are you sure you want to submit your assessment? You cannot modify your answers after submission.
            </p>
            <div style={{ display: 'flex', gap: '14px', justifyContent: 'center' }}>
              <button onClick={() => setShowSubmitWarning(false)} className="btn-secondary" style={{ padding: '12px 24px' }}>
                Cancel
              </button>
              <button onClick={confirmManualSubmit} className="btn-gold" style={{ padding: '12px 24px' }}>
                <CheckCircle size={16} /> Yes, Submit Assessment
              </button>
            </div>
          </div>
        </div>
      )}

      {showFullscreenWarning && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(239, 68, 68, 0.95)', backdropFilter: 'blur(15px)',
          zIndex: 10000, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px'
        }}>
          <div className="glass-panel" style={{ maxWidth: '600px', width: '100%', padding: '40px', textAlign: 'center', background: 'var(--bg-dark)', border: '1px solid var(--accent-red)', borderTop: '4px solid var(--accent-red)', boxShadow: '0 0 50px rgba(239, 68, 68, 0.3)' }}>
            <AlertCircle size={64} className="text-red" style={{ margin: '0 auto 20px auto', animation: 'pulse-glow 2s infinite' }} />
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '16px', color: '#fff' }}>Fullscreen Exited!</h3>
            <p style={{ color: '#fca5a5', marginBottom: '30px', lineHeight: '1.6', fontSize: '1.1rem' }}>
              You are not allowed to leave fullscreen mode during an active assessment.
              Please return to fullscreen immediately, or your test will be terminated.
            </p>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
              <button onClick={submitFromFullscreenWarning} className="btn-secondary" style={{ padding: '14px 24px', borderColor: 'rgba(239, 68, 68, 0.5)', color: '#fca5a5' }}>
                End Test Now
              </button>
              <button onClick={returnToFullscreen} className="btn-primary" style={{ padding: '14px 30px', background: 'var(--accent-red)', color: '#fff', border: 'none', fontWeight: 700 }}>
                Return to Fullscreen
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
