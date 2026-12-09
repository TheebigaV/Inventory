'use client';

import { useState, useRef, useEffect } from 'react';
import api from '@/lib/api';
import {
  HiOutlineSparkles,
  HiOutlineX,
  HiOutlinePaperAirplane,
  HiOutlineVolumeUp,
  HiOutlineVolumeOff,
  HiOutlineMicrophone,
} from 'react-icons/hi';

type Lang = 'en' | 'ta' | 'si';

interface Highlight {
  label: string;
  value: string;
}

interface Message {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  lang?: Lang;
  highlights?: Highlight[];
  suggestions?: string[];
}

const UI_COPY: Record<
  Lang,
  {
    subtitle: string;
    welcome: string;
    placeholder: string;
    analyzing: string;
    error: string;
    prompts: string[];
  }
> = {
  en: {
    subtitle: 'English • தமிழ் • සිංහල',
    welcome:
      'Hi! I am **InvenTrack AI**. Ask me anything about stock levels, demand forecasts, reorders, borrowings, dead stock, or specific items.',
    placeholder: 'Ask or use mic (English)...',
    analyzing: 'Analyzing inventory data...',
    error: 'Sorry, I had trouble reaching the AI service. Please try again.',
    prompts: [
      'Give me an inventory summary',
      'What items need reordering?',
      'What about Christmas demand?',
      'Show overdue borrowings',
    ],
  },
  ta: {
    subtitle: 'தமிழ் AI உதவியாளர் • நேரடி தரவு',
    welcome:
      'வணக்கம்! நான் **InvenTrack AI**. கையிருப்பு, தேவை கணிப்பு, மீள் ஆர்டர், கடன்கள், அல்லது எந்தவொரு பொருளைப் பற்றியும் கேளுங்கள்.',
    placeholder: 'பொருட்கள், மீள் ஆர்டர், கடன்கள் பற்றி கேளுங்கள்...',
    analyzing: 'தரவுகளை ஆய்வு செய்கிறது...',
    error: 'மன்னிக்கவும், AI சேவையை அணுக முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    prompts: [
      'சுருக்கம் காட்டு',
      'எந்த பொருட்களை மீள் ஆர்டர் செய்ய வேண்டும்?',
      'கிறிஸ்துமஸ் தேவை எப்படி உள்ளது?',
      'காலாவதியான கடன்களைக் காட்டு',
    ],
  },
  si: {
    subtitle: 'සිංහල AI සහායක • සජීවී දත්ත',
    welcome:
      'ආයුබෝවන්! මම **InvenTrack AI**. තොග මට්ටම්, ඉල්ලුම් පුරෝකථන, නැවත ඇණවුම්, ණය ගැනීම් හෝ ඕනෑම භාණ්ඩයක් ගැන අසන්න.',
    placeholder: 'භාණ්ඩ, නැවත ඇණවුම්, ණය ගැනීම් ගැන අසන්න...',
    analyzing: 'දත්ත විශ්ලේෂණය කරමින්...',
    error: 'සමාවන්න, AI සේවාවට සම්බන්ධ වීමට නොහැකි විය. නැවත උත්සාහ කරන්න.',
    prompts: [
      'තොග සාරාංශය පෙන්වන්න',
      'නැවත ඇණවුම් කළ යුතු භාණ්ඩ මොනවාද?',
      'නත්තල් ඉල්ලුම කොහොමද?',
      'ප්‍රමාද වූ ණය ගැනීම් පෙන්වන්න',
    ],
  },
};

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/•/g, '')
    .replace(/\n+/g, '. ')
    .trim();
}

function renderFormattedText(text: string) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <div key={i} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {parts.map((part, j) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={j} className="font-semibold text-[var(--text-primary)]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={j}
                className="px-1 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-[11px]"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={j}>{part}</span>;
        })}
      </div>
    );
  });
}

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>('en');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'assistant',
      lang: 'en',
      text: UI_COPY.en.welcome,
      suggestions: UI_COPY.en.prompts,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  const speakEnglishText = (text: string, msgId: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const clean = stripMarkdownForSpeech(text);
    if (!clean) return;

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'en-US';
    utterance.rate = 1.02;
    utterance.onstart = () => setSpeakingId(msgId);
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    if (!next) stopSpeaking();
  };

  const handleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Voice recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (listening) return;

    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setLang('en');
        sendQuestion(transcript, 'en');
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleLanguageChange = (nextLang: Lang) => {
    stopSpeaking();
    setLang(nextLang);
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        role: 'assistant',
        lang: nextLang,
        text: UI_COPY[nextLang].welcome,
        suggestions: UI_COPY[nextLang].prompts,
      },
    ]);
  };

  const sendQuestion = async (questionText: string, forcedLang?: Lang) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    let activeLang: Lang = forcedLang || lang;
    if (!forcedLang) {
      if (/[\u0B80-\u0BFF]/.test(trimmed)) activeLang = 'ta';
      else if (/[\u0D80-\u0DFF]/.test(trimmed)) activeLang = 'si';
    }

    if (activeLang !== lang) setLang(activeLang);

    const userMsg: Message = {
      id: Date.now(),
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/ask', {
        question: trimmed,
        language: activeLang,
      });
      const answerText = res.data?.answer || UI_COPY[activeLang].error;
      const aiMsgId = Date.now() + 1;
      const aiMsg: Message = {
        id: aiMsgId,
        role: 'assistant',
        lang: activeLang,
        text: answerText,
        highlights: res.data?.highlights,
        suggestions: res.data?.suggestions,
      };
      setMessages((prev) => [...prev, aiMsg]);

      // Auto-read AI answer in English when voice output is enabled
      if (voiceEnabled && activeLang === 'en') {
        speakEnglishText(answerText, aiMsgId);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          lang: activeLang,
          text: UI_COPY[activeLang].error,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const copy = UI_COPY[lang];

  return (
    <>
      {/* Floating Ask AI Button */}
      <button
        type="button"
        onClick={() => {
          if (open) stopSpeaking();
          setOpen((v) => !v);
        }}
        aria-label="Toggle AI Inventory Assistant"
        className="fixed bottom-5 right-20 z-50 flex items-center gap-2 px-4 py-3 rounded-full shadow-lg bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-semibold text-sm transition-all duration-200 hover:scale-105 active:scale-95"
      >
        <HiOutlineSparkles className="w-5 h-5" />
        <span>Ask AI</span>
      </button>

      {/* Chat Drawer */}
      {open && (
        <div className="fixed bottom-20 right-5 z-50 w-[370px] sm:w-[430px] max-w-[calc(100vw-2rem)] h-[560px] max-h-[calc(100vh-7rem)] rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] shadow-2xl flex flex-col overflow-hidden dash-fade-up">
          {/* Header with Language & Voice Controls */}
          <div className="px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <HiOutlineSparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight truncate">InvenTrack AI</div>
                <div className="text-[11px] text-emerald-100 truncate">{copy.subtitle}</div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleVoice}
                title={voiceEnabled ? 'Voice Answer On (English only)' : 'Voice Answer Off'}
                className={`p-1.5 rounded-lg transition-colors ${
                  voiceEnabled ? 'bg-white/20 text-white' : 'text-white/70 hover:bg-white/10'
                }`}
                aria-label="Toggle Voice Output"
              >
                {voiceEnabled ? <HiOutlineVolumeUp className="w-4 h-4" /> : <HiOutlineVolumeOff className="w-4 h-4" />}
              </button>

              <div className="flex items-center bg-black/20 rounded-lg p-0.5 text-[11px] font-semibold">
                {(['en', 'ta', 'si'] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleLanguageChange(code)}
                    className={`px-2 py-0.5 rounded-md transition-colors ${
                      lang === code ? 'bg-white text-emerald-700' : 'text-white/85 hover:text-white'
                    }`}
                  >
                    {code === 'en' ? 'EN' : code === 'ta' ? 'தமிழ்' : 'සිංහල'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setOpen(false);
                }}
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                aria-label="Close AI Assistant"
              >
                <HiOutlineX className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* English-Only Voice Notice Banner */}
          <div className="px-3.5 py-1.5 bg-emerald-500/10 border-b border-[var(--border-color)] flex items-center justify-between text-[11px] text-[var(--text-secondary)] shrink-0">
            <span className="flex items-center gap-1.5">
              <HiOutlineVolumeUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              Voice output &amp; mic currently support <strong>English only</strong>
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {voiceEnabled ? 'Voice ON' : 'Muted'}
            </span>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs ${
                    msg.role === 'user'
                      ? 'bg-emerald-600 text-white rounded-br-sm'
                      : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-bl-sm'
                  }`}
                >
                  {msg.role === 'user' ? msg.text : renderFormattedText(msg.text)}

                  {msg.highlights && msg.highlights.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-[var(--border-color)] grid grid-cols-3 gap-1.5">
                      {msg.highlights.map((h) => (
                        <div
                          key={h.label}
                          className="px-2 py-1 rounded-lg bg-emerald-500/10 text-center"
                        >
                          <div className="text-[10px] text-[var(--text-secondary)] truncate">{h.label}</div>
                          <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 truncate">
                            {h.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.role === 'assistant' && (msg.lang ?? 'en') === 'en' && (
                    <div className="mt-2 pt-1.5 border-t border-[var(--border-color)] flex items-center justify-end">
                      {speakingId === msg.id ? (
                        <button
                          type="button"
                          onClick={stopSpeaking}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-500 hover:underline"
                        >
                          <HiOutlineVolumeOff className="w-3.5 h-3.5" /> Stop Voice
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => speakEnglishText(msg.text, msg.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                        >
                          <HiOutlineVolumeUp className="w-3.5 h-3.5" /> Listen (EN)
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {msg.role === 'assistant' && msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.suggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => sendQuestion(sug)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors text-left"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" />
                  <span>{copy.analyzing}</span>
                </div>
              </div>
            )}
          </div>

          {/* Input with English Mic */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-secondary)] flex items-center gap-2 shrink-0"
          >
            <button
              type="button"
              onClick={handleVoiceInput}
              title="Speak question in English"
              className={`p-2.5 rounded-xl border transition-colors shrink-0 ${
                listening
                  ? 'bg-red-500 text-white border-red-500 animate-pulse'
                  : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:text-emerald-600'
              }`}
              aria-label="Voice input (English)"
            >
              <HiOutlineMicrophone className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Listening (English)...' : copy.placeholder}
              className="form-input !py-2 !px-3 text-xs flex-1"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 transition-colors shrink-0"
              aria-label="Send question"
            >
              <HiOutlinePaperAirplane className="w-4 h-4 rotate-90" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
