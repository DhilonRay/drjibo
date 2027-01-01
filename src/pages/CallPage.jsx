import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  PhoneCall,
  Send,
  ShieldCheck,
  FileText,
  CalendarCheck,
  Thermometer,
} from 'lucide-react';
import { DOCTORS } from '../data/doctors.js';

export default function CallPage({ selectedDoctor, activeAppointment, onBook, onEndCallLog }) {
  const doctor = selectedDoctor || DOCTORS[0];
  const localVideoRef = useRef(null);
  const streamRef = useRef(null);

  const [callState, setCallState] = useState('waiting'); // waiting | active | ended
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [camStatus, setCamStatus] = useState('idle'); // idle | ready | unavailable
  const [seconds, setSeconds] = useState(0);
  const [noteInput, setNoteInput] = useState('');
  const [tempNote, setTempNote] = useState('');
  const [chatLog, setChatLog] = useState([
    {
      sender: 'doctor',
      text: `Hello! I’m ${doctor.name}. Whenever you’re ready, click Start Video Call and share your child’s symptoms.`,
    },
  ]);

  useEffect(() => {
    setChatLog([
      {
        sender: 'doctor',
        text: `Hello! I’m ${doctor.name}. Whenever you’re ready, click Start Video Call and share your child’s symptoms.`,
      },
    ]);
    setCallState('waiting');
    setSeconds(0);
  }, [doctor.id]);

  useEffect(() => {
    if (callState !== 'active') return undefined;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [callState]);

  useEffect(() => {
    return () => {
      stopLocalStream();
    };
  }, []);

  const stopLocalStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startLocalPreview = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamStatus('unavailable');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setCamStatus('ready');
    } catch {
      setCamStatus('unavailable');
    }
  };

  const handleJoinCall = async () => {
    setCallState('active');
    setSeconds(0);
    await startLocalPreview();
  };

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const toggleCam = () => {
    const next = !camOn;
    setCamOn(next);
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const handleEndCall = async () => {
    stopLocalStream();
    setCallState('ended');
    if (onEndCallLog) {
      try {
        await onEndCallLog({
          appointmentId: activeAppointment?.id || '',
          doctorId: doctor.id,
          doctorName: doctor.name,
          status: 'ended',
          durationSeconds: seconds,
          summaryNote: `Video consultation completed with ${doctor.name}.`,
        });
      } catch {
        // Non-blocking log
      }
    }
  };

  const handleSendNote = (e) => {
    e.preventDefault();
    const text = noteInput.trim();
    if (!text) return;
    setChatLog((prev) => [
      ...prev,
      { sender: 'parent', text },
      {
        sender: 'doctor',
        text: 'Got it, thanks for sharing. I’ve noted that for our consultation checklist.',
      },
    ]);
    setNoteInput('');
  };

  const handleShareVitals = () => {
    const val = tempNote.trim() || '100.8°F';
    setChatLog((prev) => [
      ...prev,
      { sender: 'parent', text: `Shared reading — Temperature: ${val}` },
    ]);
    setTempNote('');
  };

  const formatTimer = (total) => {
    const mins = String(Math.floor(total / 60)).padStart(2, '0');
    const secs = String(total % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  };

  return (
    <>
      <div className="page-header">
        <div className="container" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div>
            <h1>Online video consultation</h1>
            <p>
              Private telehealth room with <strong>{doctor.name}</strong> ({doctor.specialty})
              {activeAppointment ? ` · ${activeAppointment.date} at ${activeAppointment.timeSlot}` : ''}
            </p>
          </div>
          <span className="notice-banner notice-info" style={{ padding: '0.55rem 0.9rem' }}>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Private room · Audio & video preview ready</span>
          </span>
        </div>
      </div>

      <section className="call-page-wrap">
        <div className="container">
          {callState === 'ended' ? (
            <div className="empty-card" style={{ maxWidth: 620, marginInline: 'auto', padding: '2.5rem 2rem' }}>
              <FileText size={44} color="#0D7377" aria-hidden="true" />
              <h2>Consultation ended</h2>
              <p style={{ color: 'var(--ink-secondary)' }}>
                Call duration: <strong>{formatTimer(seconds)}</strong> with {doctor.name}. Remember to keep your child
                hydrated, monitor temperature, and follow up if symptoms change.
              </p>

              <div className="notice-banner notice-info" style={{ width: '100%', textAlign: 'left', marginTop: '0.5rem' }}>
                <div>
                  <strong>After-visit checklist</strong>
                  <div style={{ marginTop: '0.25rem', fontSize: '0.86rem' }}>
                    • Offer small frequent sips of water or ORS<br />
                    • Record temperature readings every 4–6 hours<br />
                    • Return to emergency care immediately for trouble breathing or unusual drowsiness
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.7rem', marginTop: '0.6rem' }}>
                <button type="button" className="btn btn-primary" onClick={() => setCallState('waiting')}>
                  Rejoin room
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => onBook(doctor)}>
                  <CalendarCheck size={16} aria-hidden="true" />
                  <span>Book follow-up</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="call-layout">
              <div className="call-stage">
                <div className="call-remote-view">
                  <img src={doctor.photo} alt={doctor.name} />
                  <div className="call-remote-scrim" />

                  <div className="call-hud-top">
                    <div className="call-badge">
                      <span className={`live-dot ${callState === 'active' ? '' : 'waiting'}`} aria-hidden="true" />
                      <span>
                        {callState === 'active' ? `Connected · ${formatTimer(seconds)}` : 'Waiting room · Ready'}
                      </span>
                    </div>
                    <div className="call-badge">{doctor.name}</div>
                  </div>

                  {callState === 'waiting' && (
                    <div
                      style={{
                        position: 'absolute',
                        zIndex: 3,
                        textAlign: 'center',
                        padding: '1.5rem 1.75rem',
                        borderRadius: 'var(--radius-lg)',
                        background: 'rgba(9, 25, 29, 0.78)',
                        backdropFilter: 'blur(10px)',
                        color: '#fff',
                        maxWidth: 360,
                      }}
                    >
                      <h2 style={{ color: '#fff', fontSize: '1.35rem', marginBottom: '0.45rem' }}>
                        Ready to connect?
                      </h2>
                      <p style={{ fontSize: '0.89rem', color: 'rgba(255,255,255,0.82)', marginBottom: '1.15rem' }}>
                        Find a quiet, well-lit spot with your child. Your browser will ask permission for your camera
                        and microphone.
                      </p>
                      <button type="button" className="btn btn-primary btn-lg" onClick={handleJoinCall}>
                        <PhoneCall size={18} aria-hidden="true" />
                        <span>Start Video Call</span>
                      </button>
                    </div>
                  )}

                  <div className="call-pip" aria-label="Your camera preview">
                    {camStatus === 'ready' && camOn ? (
                      <video ref={localVideoRef} autoPlay muted playsInline />
                    ) : (
                      <span style={{ padding: '0.5rem' }}>
                        {camStatus === 'unavailable'
                          ? 'Camera preview unavailable'
                          : !camOn
                            ? 'Camera paused'
                            : 'Your video appears here'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="call-controls" role="toolbar" aria-label="Call controls">
                  <button
                    type="button"
                    className={`ctrl-btn ${!micOn ? 'is-off' : ''}`}
                    onClick={toggleMic}
                    aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
                    aria-pressed={!micOn}
                  >
                    {micOn ? <Mic size={20} /> : <MicOff size={20} />}
                  </button>

                  <button
                    type="button"
                    className={`ctrl-btn ${!camOn ? 'is-off' : ''}`}
                    onClick={toggleCam}
                    aria-label={camOn ? 'Turn off camera' : 'Turn on camera'}
                    aria-pressed={!camOn}
                  >
                    {camOn ? <Video size={20} /> : <VideoOff size={20} />}
                  </button>

                  {callState === 'active' ? (
                    <button type="button" className="ctrl-btn end-call" onClick={handleEndCall}>
                      <PhoneOff size={18} aria-hidden="true" />
                      <span>End Call</span>
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={handleJoinCall}>
                      <PhoneCall size={17} aria-hidden="true" />
                      <span>Join Now</span>
                    </button>
                  )}
                </div>
              </div>

              <aside className="call-side-panel">
                <div>
                  <h2 style={{ fontSize: '1.08rem', marginBottom: '0.2rem' }}>Live visit notes</h2>
                  <p style={{ fontSize: '0.83rem', color: 'var(--ink-secondary)' }}>
                    Send questions, temperature readings, or medicine names during the call.
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '0.45rem',
                    padding: '0.6rem',
                    background: 'var(--bg-page)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <Thermometer size={18} color="#D96549" style={{ alignSelf: 'center', flexShrink: 0 }} aria-hidden="true" />
                  <input
                    type="text"
                    aria-label="Child temperature reading"
                    placeholder="Temp e.g. 101.2°F"
                    value={tempNote}
                    onChange={(e) => setTempNote(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      border: 0,
                      background: 'transparent',
                      fontSize: '0.86rem',
                      outline: 'none',
                    }}
                  />
                  <button type="button" className="btn btn-soft btn-sm" onClick={handleShareVitals}>
                    Share
                  </button>
                </div>

                <div className="call-chat-list" role="log" aria-live="polite">
                  {chatLog.map((entry, idx) => (
                    <div key={idx} className={`call-chat-item ${entry.sender === 'parent' ? 'parent' : ''}`}>
                      {entry.text}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendNote} style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    aria-label="Message the doctor"
                    placeholder="Type a message..."
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      minHeight: 42,
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid var(--border-input)',
                      padding: '0.45rem 0.9rem',
                      fontSize: '0.9rem',
                    }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" aria-label="Send message">
                    <Send size={15} aria-hidden="true" />
                  </button>
                </form>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
