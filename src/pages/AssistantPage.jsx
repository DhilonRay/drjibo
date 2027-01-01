import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Send, AlertTriangle, Video, CalendarCheck } from 'lucide-react';
import { AGE_GROUPS, QUICK_SYMPTOMS, getDoctorsByIds } from '../data/doctors.js';
import { buildPediatricGuidance } from '../lib/assistant.js';

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  urgency: 'routine',
  text:
    'Hi, I’m Jibo AI Helper. Ask me general questions about your child’s health—like fever comfort, night coughs, rashes, nutrition, sleep, or vaccine timing—and I’ll suggest the right pediatrician if you want to book a call.\n\n*I share general pediatric information and do not replace a medical diagnosis.*',
  suggestedDoctorIds: [],
};

function renderFormattedText(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export default function AssistantPage({
  pendingPrompt,
  onClearPendingPrompt,
  onBook,
  onVideoCall,
  onSaveMessage,
  initialMessages = [],
}) {
  const [ageGroup, setAgeGroup] = useState('toddler');
  const [messages, setMessages] = useState(() =>
    initialMessages.length > 0 ? [INITIAL_MESSAGE, ...initialMessages] : [INITIAL_MESSAGE]
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (initialMessages.length > 0) {
      setMessages([INITIAL_MESSAGE, ...initialMessages]);
    }
  }, [initialMessages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  useEffect(() => {
    if (pendingPrompt) {
      sendQuestion(pendingPrompt);
      onClearPendingPrompt();
    }
  }, [pendingPrompt]);

  const sendQuestion = async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      ageGroup,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    onSaveMessage?.({ role: 'user', text, ageGroup, urgency: 'routine', suggestedDoctorIds: [] });

    try {
      const isStandalone =
        window.location.hostname === 'appassets.androidplatform.net' ||
        window.location.protocol === 'file:';
      const endpoints = isStandalone
        ? ['https://drjibo.vercel.app/api/chat', 'https://drjibo.com/api/chat']
        : ['/api/chat', 'https://drjibo.vercel.app/api/chat'];

      let data = null;
      for (const endpoint of endpoints) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text, ageGroup }),
            signal: controller.signal,
          });
          if (res && res.ok) {
            data = await res.json();
            break;
          }
        } catch {
          // Try next fail-safe endpoint or fall back offline
        } finally {
          clearTimeout(timer);
        }
      }

      if (!data) {
        data = buildPediatricGuidance(text, ageGroup);
      }

      const botMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        urgency: data.urgency || 'routine',
        suggestedDoctorIds: data.suggestedDoctorIds || ['dr-anika-rahman'],
      };
      setMessages((prev) => [...prev, botMsg]);
      onSaveMessage?.({
        role: 'assistant',
        text: String(botMsg.text || '').slice(0, 4000),
        ageGroup,
        urgency: botMsg.urgency,
        suggestedDoctorIds: (botMsg.suggestedDoctorIds || []).slice(0, 5),
      });
    } catch {
      const fallback = buildPediatricGuidance(text, ageGroup);
      const botMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: fallback.reply,
        urgency: fallback.urgency,
        suggestedDoctorIds: fallback.suggestedDoctorIds,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      sendQuestion(input);
    }
  };

  return (
    <>
      <div className="page-header">
        <div className="container">
          <h1>Jibo AI Pediatric Helper</h1>
          <p>Ask everyday child health questions, check urgent warning signs, and get matched with the right specialist.</p>
        </div>
      </div>

      <div className="container assistant-layout">
        <aside className="assistant-sidebar">
          <div>
            <h2>Child’s age group</h2>
            <div className="age-pill-list" role="group" aria-label="Child age group">
              {AGE_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`chip ${ageGroup === g.id ? 'is-active' : ''}`}
                  style={{ minHeight: 34, padding: '0.32rem 0.75rem', fontSize: '0.8rem' }}
                  onClick={() => setAgeGroup(g.id)}
                >
                  {g.short}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2>Common parent questions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {QUICK_SYMPTOMS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="topic-btn"
                  onClick={() => sendQuestion(item.prompt)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="notice-banner notice-urgent" style={{ fontSize: '0.82rem' }}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <span>
              For breathing trouble, seizures, bluish lips, or fever in a baby under 3 months, call <strong>999</strong>{' '}
              immediately.
            </span>
          </div>
        </aside>

        <section className="chat-panel" aria-label="AI Pediatric Chat">
          <div className="chat-topbar">
            <div className="chat-brand">
              <div className="chat-bot-icon" aria-hidden="true">
                <Sparkles size={20} />
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '1rem' }}>Jibo AI Helper</strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--green-600)', fontWeight: 600 }}>
                  General child health guidance & doctor finder
                </span>
              </div>
            </div>
            <span className="chip" style={{ cursor: 'default', minHeight: 32, fontSize: '0.78rem' }}>
              {AGE_GROUPS.find((g) => g.id === ageGroup)?.label}
            </span>
          </div>

          <div className="chat-messages" role="log" aria-live="polite">
            {messages.map((msg) => {
              const suggestedDocs =
                msg.role === 'assistant' && msg.suggestedDoctorIds?.length
                  ? getDoctorsByIds(msg.suggestedDoctorIds)
                  : [];

              return (
                <div
                  key={msg.id}
                  className={`msg-row ${msg.role} ${msg.urgency === 'urgent' ? 'is-urgent' : ''}`}
                >
                  {msg.urgency === 'urgent' && msg.role === 'assistant' && (
                    <div className="notice-banner notice-urgent" role="alert" style={{ padding: '0.55rem 0.85rem' }}>
                      <AlertTriangle size={16} aria-hidden="true" />
                      <strong>Urgent symptom alert — seek prompt medical care</strong>
                    </div>
                  )}

                  <div className="msg-bubble">{renderFormattedText(msg.text)}</div>

                  {suggestedDocs.length > 0 && (
                    <div className="suggested-docs-wrap">
                      {suggestedDocs.map((doc) => (
                        <div key={doc.id} className="suggested-doc-card">
                          <div className="suggested-doc-top">
                            <img src={doc.photo} alt={doc.name} />
                            <div>
                              <strong style={{ display: 'block', fontSize: '0.9rem' }}>{doc.name}</strong>
                              <span style={{ fontSize: '0.78rem', color: 'var(--teal-700)' }}>{doc.specialty}</span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '0.45rem' }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              style={{ flex: 1 }}
                              onClick={() => onBook(doc)}
                            >
                              <CalendarCheck size={14} aria-hidden="true" />
                              <span>Book</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-soft btn-sm"
                              onClick={() => onVideoCall(doc)}
                              aria-label={`Video call ${doc.name}`}
                            >
                              <Video size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="msg-row assistant">
                <div className="msg-bubble" style={{ color: 'var(--ink-secondary)' }}>
                  Thinking carefully about your question...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form className="chat-composer" onSubmit={handleSubmit}>
            <label htmlFor="ai-chat-input" className="visually-hidden">
              Ask a child health question
            </label>
            <textarea
              id="ai-chat-input"
              rows={1}
              maxLength={1200}
              placeholder="Ask about fever, cough, rash, sleep, food, or vaccines..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
              <Send size={16} aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
