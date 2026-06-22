import React, { useMemo } from 'react';
import { Clock, CheckCircle, XCircle, MinusCircle, Award, TrendingUp, BarChart2, ArrowLeft } from 'lucide-react';

const ScorecardView = ({ submission, test, testStats, onClose }) => {
  const { score, percentage, answers_json, timings_json, student_id } = submission;
  const answers = JSON.parse(answers_json || '{}');
  const timings = timings_json ? JSON.parse(timings_json) : {};

  // Analytics Engine
  const { correct, wrong, unattempted, timeStats } = useMemo(() => {
    let c = 0, w = 0, u = 0;
    let totalSecs = 0;
    let minTime = Infinity;
    let maxTime = -1;
    let minQId = null;
    let maxQId = null;

    test.questions.forEach(q => {
      // Accuracy
      const ans = answers[q.id];
      if (!ans) u++;
      else if (ans.toUpperCase() === q.correct_option.toUpperCase()) c++;
      else w++;

      // Timings
      const t = timings[q.id] || 0;
      totalSecs += t;
      if (t > 0 && t < minTime) { minTime = t; minQId = q.id; }
      if (t > maxTime) { maxTime = t; maxQId = q.id; }
    });

    const avg = test.questions.length > 0 ? (totalSecs / test.questions.length) : 0;
    
    return {
      correct: c,
      wrong: w,
      unattempted: u,
      timeStats: {
        avg: Math.round(avg),
        min: minTime === Infinity ? 0 : minTime,
        max: maxTime === -1 ? 0 : maxTime,
        minQId,
        maxQId
      }
    };
  }, [test, answers, timings]);

  // Formatting seconds into MM:SS format
  const formatTime = (secs) => {
    if (secs === 0 || isNaN(secs)) return '0s';
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    if (mins === 0) return `${remainingSecs}s`;
    return `${mins}m ${remainingSecs}s`;
  };

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '60px', width: '100%' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto', paddingTop: '20px' }}>
        
        {/* Header Action */}
        <div style={{ marginBottom: '20px' }}>
          <button 
            onClick={onClose}
            className="btn-primary" 
            style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '8px', 
              background: 'transparent',
              border: '1px solid var(--border-glass)',
              color: 'var(--text-secondary)'
            }}
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>
        </div>

        {/* Top Banner Stats */}
        <div className="glass-panel" style={{ padding: '30px', textAlign: 'center', marginBottom: '20px', position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: '4px',
            background: 'linear-gradient(90deg, var(--accent-emerald), var(--accent-gold))'
          }}></div>
          
          <Award size={48} color="var(--accent-gold)" style={{ margin: '0 auto 10px auto' }} />
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '5px' }}>Performance Diagnostic</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>Assessment: {test.title}</p>
          
          <div style={{ display: 'inline-block', padding: '20px 40px', borderRadius: 'var(--radius-lg)', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)' }}>
            <h3 style={{ fontSize: '3.5rem', fontWeight: 800, color: 'var(--accent-emerald)', margin: '0 0 5px 0', lineHeight: 1 }}>{score}</h3>
            <span style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 600 }}>Points Earned ({percentage}%)</span>
          </div>
        </div>

        {/* Twin Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '30px' }}>
          
          {/* Accuracy Breakdown */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem', marginBottom: '20px', color: 'var(--text-primary)' }}>
              <BarChart2 size={20} color="var(--accent-blue)" />
              Accuracy Breakdown
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(16, 185, 129, 0.05)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}><CheckCircle size={16} color="var(--accent-emerald)" /> Correct</span>
                <strong style={{ fontSize: '1.2rem', color: 'var(--accent-emerald)' }}>{correct}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(239, 68, 68, 0.05)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}><XCircle size={16} color="var(--accent-red)" /> Incorrect</span>
                <strong style={{ fontSize: '1.2rem', color: 'var(--accent-red)' }}>{wrong}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}><MinusCircle size={16} color="var(--text-muted)" /> Unattempted</span>
                <strong style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>{unattempted}</strong>
              </div>
            </div>
          </div>

          {/* Time Diagnostics */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem', marginBottom: '20px', color: 'var(--text-primary)' }}>
              <Clock size={20} color="var(--accent-gold)" />
              Time Analytics
            </h4>
            
            {!timings_json ? (
              <div style={{ padding: '30px 10px', textAlign: 'center', color: 'var(--text-muted)' }}>
                Time tracking was not recorded for this submission.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Avg Time / Question</span>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--accent-gold)' }}>{formatTime(timeStats.avg)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Shortest Time</span>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--accent-emerald)' }}>{formatTime(timeStats.min)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Longest Time</span>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--accent-red)' }}>{formatTime(timeStats.max)}</strong>
                </div>
              </div>
            )}
          </div>

          {/* Cohort Performance */}
          {testStats && (
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem', marginBottom: '20px', color: 'var(--text-primary)' }}>
                <TrendingUp size={20} color="var(--accent-purple)" />
                Cohort Performance
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Class Maximum</span>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--accent-emerald)' }}>{testStats.max} Points</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Class Average</span>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--accent-gold)' }}>{testStats.avg} Points</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-glass)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Class Minimum</span>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--accent-red)' }}>{testStats.min} Points</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Detailed Question Review */}
        <h3 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '20px', paddingLeft: '10px', borderLeft: '4px solid var(--accent-blue)' }}>
          Detailed Review
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {test.questions.map((q, idx) => {
            const givenAns = answers[q.id];
            const isCorrect = givenAns && givenAns.toUpperCase() === q.correct_option.toUpperCase();
            const timeTaken = timings[q.id] || 0;
            const hasTime = !!timings_json;

            let badge = null;
            if (!givenAns) badge = <span className="badge badge-gray"><MinusCircle size={12} style={{ display: 'inline', marginRight: '4px' }}/> Unattempted</span>;
            else if (isCorrect) badge = <span className="badge badge-gold" style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--accent-emerald)', borderColor: 'rgba(16,185,129,0.3)' }}><CheckCircle size={12} style={{ display: 'inline', marginRight: '4px' }}/> Correct</span>;
            else badge = <span className="badge" style={{ background: 'rgba(239,68,68,0.15)', color: 'var(--accent-red)', borderColor: 'rgba(239,68,68,0.3)' }}><XCircle size={12} style={{ display: 'inline', marginRight: '4px' }}/> Incorrect</span>;

            return (
              <div key={q.id} className="glass-panel" style={{ padding: '24px', position: 'relative', overflow: 'hidden' }}>
                {/* Left color bar indicator */}
                <div style={{
                  position: 'absolute', top: 0, left: 0, bottom: 0, width: '4px',
                  background: !givenAns ? 'var(--text-muted)' : isCorrect ? 'var(--accent-emerald)' : 'var(--accent-red)'
                }}></div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', paddingLeft: '10px' }}>
                  <strong style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>Question {idx + 1}</strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {hasTime && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.03)', padding: '4px 8px', borderRadius: '4px' }}>
                        <Clock size={12} /> {formatTime(timeTaken)}
                      </span>
                    )}
                    {badge}
                  </div>
                </div>

                <div style={{ paddingLeft: '10px' }}>
                  <p style={{ fontSize: '1.05rem', lineHeight: '1.6', marginBottom: '20px', color: 'var(--text-secondary)' }}>
                    {q.question_text}
                  </p>
                  
                  {q.question_image && (
                    <div style={{ marginBottom: '20px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border-glass)' }}>
                      <img src={q.question_image} alt="Question figure" style={{ width: '100%', maxHeight: '300px', objectFit: 'contain', display: 'block', background: '#fff' }} />
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {['A', 'B', 'C', 'D'].map(optKey => {
                      const isThisCorrect = q.correct_option.toUpperCase() === optKey;
                      const isThisSelected = givenAns && givenAns.toUpperCase() === optKey;

                      let rowStyle = {
                        padding: '12px 16px',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-glass)',
                        background: 'rgba(255, 255, 255, 0.02)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                      };

                      if (isThisCorrect) {
                        rowStyle.border = '1px solid var(--accent-emerald)';
                        rowStyle.background = 'rgba(16, 185, 129, 0.08)';
                      } else if (isThisSelected && !isThisCorrect) {
                        rowStyle.border = '1px solid var(--accent-red)';
                        rowStyle.background = 'rgba(239, 68, 68, 0.08)';
                      }

                      return (
                        <div key={optKey} style={rowStyle}>
                          <div style={{
                            width: '28px', height: '28px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            borderRadius: '50%',
                            background: isThisCorrect ? 'var(--accent-emerald)' : (isThisSelected ? 'var(--accent-red)' : 'rgba(255, 255, 255, 0.1)'),
                            color: (isThisCorrect || isThisSelected) ? '#000' : 'var(--text-secondary)',
                            fontWeight: 'bold',
                            fontSize: '0.9rem'
                          }}>
                            {optKey}
                          </div>
                          
                          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <span style={{ color: 'var(--text-primary)', fontSize: '0.95rem' }}>Option {optKey}</span>
                          </div>

                          {isThisSelected && <span style={{ fontSize: '0.8rem', color: isThisCorrect ? 'var(--accent-emerald)' : 'var(--accent-red)', fontWeight: 600 }}>Your Answer</span>}
                          {isThisCorrect && !isThisSelected && <span style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>Correct Answer</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ScorecardView;
