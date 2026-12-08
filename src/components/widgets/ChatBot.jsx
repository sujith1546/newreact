import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabaseClient';
import {
  X, Send, Loader2, Bot, User, Atom, RotateCcw, Trash2, Copy, Check,
  ChevronDown, ChevronUp, Info, Mic, Cpu, Layers, Code, Zap, Paperclip,
  Volume2, VolumeX, AlertCircle, Sparkles, Briefcase, Code2, Rocket, FileText
} from 'lucide-react';
import { useIsland } from '../../context/IslandContext';
import { useTheme } from '../../context/ThemeContext';
import ThoughtTrace from './ThoughtTrace';
import RagFaithfulnessInspector from './RagFaithfulnessInspector';
import SkillChart from './GenerativeUI/SkillChart';
import ProjectCarousel from './GenerativeUI/ProjectCarousel';
import BentoBox from './GenerativeUI/BentoBox';
import ReactMarkdown from 'react-markdown';

import { usePersona } from '../../context/PersonaContext';
import useRealtimeData from '../../hooks/useRealtimeData';

const RATE_LIMIT_STORAGE_KEY = 'pcms_chatbot_queries_v1';

function getRecentQueries() {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_STORAGE_KEY);
    if (!raw) return [];
    const timestamps = JSON.parse(raw);
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    return timestamps.filter((t) => t > oneHourAgo);
  } catch {
    return [];
  }
}

function recordNewQuery() {
  try {
    const recent = getRecentQueries();
    recent.push(Date.now());
    localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(recent));
    return recent;
  } catch {
    return [];
  }
}

function generateUUID() {
  try { return crypto.randomUUID(); } 
  catch (e) {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}

const ROLES = [
  {
    id: "recruiter",
    label: "Recruiter",
    sub: "Hiring manager",
    desc: "Experience, certifications, resume metrics, and availability.",
    icon: Briefcase,
    accent: "blue"
  },
  {
    id: "developer",
    label: "Developer",
    sub: "Tech lead",
    desc: "Stack, ML architecture, React components, and GitHub repos.",
    icon: Code2,
    accent: "emerald"
  },
  {
    id: "founder",
    label: "Founder",
    sub: "Client",
    desc: "Full-stack delivery, freelance work, and desk routing.",
    icon: Rocket,
    accent: "orange"
  },
  {
    id: "visitor",
    label: "Visitor",
    sub: "General",
    desc: "Overview of background, education at VIT, and hobbies.",
    icon: User,
    accent: "violet"
  },
];

const ACCENTS = {
  blue: {
    chipBg: "rgba(59, 130, 246, 0.12)",
    chipText: "#2563eb",
    ringColor: "rgba(59, 130, 246, 0.45)",
    borderColor: "#3b82f6",
    activeBg: "rgba(59, 130, 246, 0.06)",
  },
  emerald: {
    chipBg: "rgba(16, 185, 129, 0.12)",
    chipText: "#059669",
    ringColor: "rgba(16, 185, 129, 0.45)",
    borderColor: "#10b981",
    activeBg: "rgba(16, 185, 129, 0.06)",
  },
  orange: {
    chipBg: "rgba(249, 115, 22, 0.12)",
    chipText: "#ea580c",
    ringColor: "rgba(249, 115, 22, 0.45)",
    borderColor: "#f97316",
    activeBg: "rgba(249, 115, 22, 0.06)",
  },
  violet: {
    chipBg: "rgba(139, 92, 246, 0.12)",
    chipText: "#7c3aed",
    ringColor: "rgba(139, 92, 246, 0.45)",
    borderColor: "#8b5cf6",
    activeBg: "rgba(139, 92, 246, 0.06)",
  },
};

const PERSONA_OPTIONS = [
  {
    id: 'recruiter',
    label: 'Recruiter',
    icon: Briefcase,
    title: 'Recruiter / Hiring Manager',
    badge: 'Recruiter',
    suggestionsLabel: 'Recruiter Quick Actions',
    desc: 'Work experience, certifications, resume metrics, & availability',
    color: '#2563eb',
    bgColor: 'rgba(59, 130, 246, 0.12)',
    greeting: "Hi there! 👔 I've set your mode to **Recruiter / Hiring Manager**. Ask me anything about Sujith's work history, certifications, resume metrics, or hiring availability!",
    questions: [
      "Download Sujith's Official Resume (PDF)",
      "Show Work Experience & STAR Metrics",
      "What is Sujith's CGPA & Academics at VIT?",
      "What certifications does Sujith hold?",
      "Is Sujith available for full-time hiring?"
    ]
  },
  {
    id: 'developer',
    label: 'Developer',
    icon: Code2,
    title: 'Developer / Tech Lead',
    badge: 'Developer',
    suggestionsLabel: 'Developer Deep-Dives',
    desc: 'Tech stack, ML architecture, React components, & GitHub repos',
    color: '#059669',
    bgColor: 'rgba(16, 185, 129, 0.12)',
    greeting: "Hey! 💻 I've configured your mode for a **Developer / Tech Lead**. Ask me about Sujith's tech stack, ML pipeline architectures, React components, or GitHub repos!",
    questions: [
      "What's your core tech stack & architecture?",
      "How was the FinBERT ML model trained?",
      "How does this Voyage AI RAG pipeline work?",
      "Show me your GitHub open-source repos",
      "Explain your WebCrypto & Session Security"
    ]
  },
  {
    id: 'founder',
    label: 'Founder',
    icon: Rocket,
    title: 'Founder / Client',
    badge: 'Founder',
    suggestionsLabel: 'Founder & Client Inquiries',
    desc: 'Full-stack application delivery, freelance work, & desk routing',
    color: '#ea580c',
    bgColor: 'rgba(249, 115, 22, 0.12)',
    greeting: "Welcome! 🚀 Mode set for **Founder / Client**. Ask me how Sujith builds full-stack applications, handles freelance projects, or how to route a project to his desk!",
    questions: [
      "Can you build a full-stack MVP for my startup?",
      "What is your typical project turnaround time?",
      "Route a project inquiry directly to your desk",
      "What end-to-end applications have you shipped?",
      "How can I book a 15-minute scoping call?"
    ]
  },
  {
    id: 'general',
    label: 'Visitor',
    icon: User,
    title: 'Peer / General Visitor',
    badge: 'Visitor',
    suggestionsLabel: 'Explorer & Discovery Prompts',
    desc: 'General overview of background, education at VIT, & hobbies',
    color: '#7c3aed',
    bgColor: 'rgba(139, 92, 246, 0.12)',
    greeting: "Hi! 👋 Welcome to Sujith's portfolio. I can answer anything about background, education at VIT Vellore, projects, skills, or hobbies!",
    questions: [
      "Tell me your story & journey into Data Science",
      "What is your experience studying at VIT Vellore?",
      "What are your career goals & CAT 2026 plans?",
      "What are your hobbies and favorite tech?",
      "How can I connect with Sujith?"
    ]
  }
];

const SUGGESTED_QUESTIONS = [
  "What projects have you built?",
  "Tell me about your ML experience",
  "What's your strongest skill?",
  "Are you available for hire?",
  "How can I contact you?",
  "What's your GitHub activity like?",
  "Tell me about your education",
  "What are you currently building?"
];

const WELCOME_MESSAGE = {
  role: 'assistant',
  content: "Hi! 👋 I'm Sujith's AI assistant. I can answer anything about my background, projects, skills, and availability. What would you like to know?"
};

// Generate crypto-random session token for API protection
const getSessionToken = () => {
  if (typeof window === 'undefined') return '';
  let token = sessionStorage.getItem('x-portfolio-session');
  if (!token) {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    token = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('x-portfolio-session', token);
  }
  return token;
};

export default function ChatBot() {
  const telemetrySessionRef = useRef(null);
  const abortControllerRef = useRef(null);
  const { persona, setPersona, hasChosenPersona, resetPersonaChoice } = usePersona();
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);

  const { data: dbSettings } = useRealtimeData('site_settings', {
    single: true,
    filter: { column: 'id', value: 1 },
  });

  const maxQueriesPerHour = dbSettings?.chatbot_max_questions_per_hour ?? 20;
  const isRateLimitEnabled = dbSettings?.chatbot_rate_limit_enabled !== false;
  const [queryHistory, setQueryHistory] = useState(getRecentQueries);

  const usedQueries = queryHistory.length;
  const remainingQueries = Math.max(0, maxQueriesPerHour - usedQueries);
  const isRateLimited = isRateLimitEnabled && remainingQueries <= 0;
  const oldestQuery = queryHistory[0] || Date.now();
  const refillMinutes = Math.max(1, Math.ceil((oldestQuery + 60 * 60 * 1000 - Date.now()) / (60 * 1000)));

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const activePersonaObj = PERSONA_OPTIONS.find(p => p.id === persona || (p.id === 'general' && persona === 'visitor')) || PERSONA_OPTIONS[3];

  const handleSelectPersona = (selectedId) => {
    const canonicalId = (selectedId === 'visitor') ? 'general' : selectedId;
    setPersona(canonicalId);
    setShowPersonaMenu(false);
    
    const matchedOpt = PERSONA_OPTIONS.find(p => p.id === canonicalId || p.id === selectedId || (p.id === 'general' && selectedId === 'visitor'));
    if (matchedOpt) {
      setMessages([
        {
          role: 'assistant',
          content: matchedOpt.greeting
        }
      ]);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('ai_session_id');
    if (!saved) return;
    supabase.from('chat_messages').select('*').eq('session_id', saved).order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data && data.length > 0) {
          telemetrySessionRef.current = saved;
        } else {
          localStorage.removeItem('ai_session_id');
        }
      });
  }, []);

  const createTelemetrySession = async () => {
    if (telemetrySessionRef.current) return telemetrySessionRef.current;
    const newId = generateUUID();
    const { data, error } = await supabase.from('chat_sessions').insert([{ id: newId }]).select().single();
    if (data && !error) {
      telemetrySessionRef.current = data.id;
      localStorage.setItem('ai_session_id', data.id);
      supabase.from('chat_messages').insert([{ id: generateUUID(), session_id: data.id, role: 'assistant', content: WELCOME_MESSAGE.content }]).then();
      return data.id;
    }
    return null;
  };
  const [isWidgetEnabled, setIsWidgetEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('portfolio_chatbot_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const handleToggle = (e) => {
      const enabled = e.detail?.enabled ?? true;
      setIsWidgetEnabled(enabled);
      if (!enabled) setIsOpen(false);
    };
    window.addEventListener('toggle-chatbot-visibility', handleToggle);
    return () => window.removeEventListener('toggle-chatbot-visibility', handleToggle);
  }, []);

  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 900);
  const [messages, setMessages] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('atom-ai-memory');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error('Failed to parse AI memory'); }
      }
    }
    return [WELCOME_MESSAGE];
  });
  
  useEffect(() => {
    // Only save complete, non-error messages to prevent corrupted state
    const toSave = messages.filter(m => !m.isError && (m.role === 'user' || (m.role === 'assistant' && m.content)));
    localStorage.setItem('atom-ai-memory', JSON.stringify(toSave));
  }, [messages]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const { aiVoice, setAiVoice, aiAutoNav, aiResponseStyle, aiShowThoughts, aiContextRange, aiReasoningDepth, aiPersona, aiTerminalMode } = useTheme();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [overridePersona, setOverridePersona] = useState('auto'); // 'auto' | 'recruiter' | 'developer'
  const [attachment, setAttachment] = useState(null); // { file, base64 }
  const fileInputRef = useRef(null);
  const { triggerIsland, setAiStatus } = useIsland();

  const DISCLAIMER_KEY = 'ai_disclaimer_dismissed';
  const [isDisclaimerDismissed, setIsDisclaimerDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISCLAIMER_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleDismissDisclaimer = () => {
    setIsDisclaimerDismissed(true);
    try {
      localStorage.setItem(DISCLAIMER_KEY, 'true');
    } catch (err) {
      console.error('Failed to save disclaimer state:', err);
    }
  };

  const handleClearChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setHasError(false);
    setIsDisclaimerDismissed(false);
    try {
      localStorage.removeItem(DISCLAIMER_KEY);
    } catch (err) {
      console.error('Failed to reset disclaimer state:', err);
    }
  };

  useEffect(() => {
    const handleClear = () => handleClearChat();
    window.addEventListener('clear-chat', handleClear);
    return () => window.removeEventListener('clear-chat', handleClear);
  }, []);

  const speakText = (text) => {
    if (!aiVoice || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    
    // Clean markdown and GenUI tags
    const cleanText = text
      .replace(/\[RENDER_SKILLS\]|\[RENDER_PROJECTS\]/g, '')
      .replace(/\[BENTO_START\][\s\S]*?\[BENTO_END\]/g, '')
      .replace(/\[NAVIGATE:[a-z]+:[^\]]*\]/gi, '')
      .replace(/\*\*/g, '')
      .replace(/#/g, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    // Attempt to pick a good voice if available
    const voices = window.speechSynthesis.getVoices();
    const premiumVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Premium') || v.name.includes('Samantha'));
    if (premiumVoice) utterance.voice = premiumVoice;
    
    window.speechSynthesis.speak(utterance);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      triggerIsland({ title: 'File too large', subtitle: 'Please use an image under 4MB', color: '#ef4444', duration: 3000 });
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => setAttachment({ file, base64: e.target.result });
    reader.readAsDataURL(file);
  };

  // Web Speech API
  const recognitionRef = useRef(null);
  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        sendMessage(transcript);
        setIsRecording(false);
      };

      recognitionRef.current.onerror = () => setIsRecording(false);
      recognitionRef.current.onend = () => setIsRecording(false);
    }
  }, []);

  const toggleRecording = () => {
    if (!recognitionRef.current) return;
    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      recognitionRef.current.start();
      setIsRecording(true);
      triggerIsland({
        title: 'Listening...',
        subtitle: 'Speak your question for Atom AI',
        icon: <Mic size={18} strokeWidth={2.5} />,
        color: '#ef4444',
        duration: 4000
      });
    }
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  const [hasError, setHasError] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-chatbot', handleOpen);
    return () => window.removeEventListener('open-chatbot', handleOpen);
  }, []);

  const [copiedIndex, setCopiedIndex] = useState(null);

  const toggleThinking = (index) => {
    setMessages(prev => prev.map((m, idx) => idx === index ? { ...m, isThinkingExpanded: !m.isThinkingExpanded } : m));
  };

  const handleCopy = (content, index) => {
    navigator.clipboard?.writeText(content);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const sendMessage = async (text) => {
    const userText = (text || input).trim();
    if ((!userText && !attachment) || isLoading) return;

    if (isRateLimited) {
      setInput('');
      setMessages(prev => [
        ...prev,
        { role: 'user', content: userText },
        {
          role: 'assistant',
          isError: true,
          content: `⚠️ **Hourly Query Quota Reached (${maxQueriesPerHour}/${maxQueriesPerHour})**\n\nTo preserve API quotas, query limits reset every hour. Your limit will refresh in approx **${refillMinutes} minutes**.\n\nIn the meantime, explore the **Projects** section or connect directly via the **Contact** page!`
        }
      ]);
      triggerIsland({
        title: 'Query Limit Reached',
        subtitle: `Refreshes in ~${refillMinutes} mins`,
        color: '#f59e0b',
        duration: 3500
      });
      return;
    }

    const updatedHistory = recordNewQuery();
    setQueryHistory(updatedHistory);

    setInput('');
    const currentAttachment = attachment;
    setAttachment(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    
    setHasError(false);
    let telemetrySid = telemetrySessionRef.current;
    if (!telemetrySid) telemetrySid = await createTelemetrySession();
    if (telemetrySid) {
      supabase.from('chat_messages').insert([{ id: generateUUID(), session_id: telemetrySid, role: 'user', content: userText }]).then();
    }
    setMessages(prev => [...prev, { role: 'user', content: userText, image: currentAttachment?.base64 }]);
    setIsLoading(true);
    if (typeof setAiStatus === 'function') setAiStatus('thinking');

    try {
      // Build multi-turn message history
      const history = messages
        .filter(m => m.content !== WELCOME_MESSAGE.content)
        .slice(-8)
        .map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content
        }));

      // Add placeholder message for the assistant with RAG tracing steps
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: '', 
        sources: [], 
        steps: [],
        isThinkingExpanded: false
      }]);

      // Call our secure backend API
      const sessionToken = getSessionToken();
      const currentContext = window.location.hash || window.location.pathname || 'homepage';
      
      triggerIsland({
        title: '⚡ Voyage AI & Groq Llama 3.3',
        subtitle: 'Embedding Query (Voyage-3-Lite KB)...',
        icon: <Sparkles size={15} />,
        color: '#3b82f6',
        duration: 2500
      });

      let res;
      try {
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
        const controller = new AbortController();
        abortControllerRef.current = controller;

        res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'x-portfolio-session': sessionToken 
          },
          signal: controller.signal,
          body: JSON.stringify({ 
            message: userText, 
            image: currentAttachment?.base64, 
            history, 
            contextPath: currentContext,
            style: aiResponseStyle,
            showThoughts: aiShowThoughts,
            contextRange: aiContextRange,
            reasoningDepth: aiReasoningDepth,
            persona: persona || aiPersona || 'general',
            customSystemPrompt: dbSettings?.chatbot_system_prompt || null
          })
        });
      } catch (netErr) {
        if (netErr.name === 'AbortError') return;
        triggerIsland({
          title: 'Network Error',
          subtitle: 'Unable to reach AI chat service.',
          color: '#f59e0b',
          duration: 4000
        });
        throw new Error('Network error: Unable to reach AI server.');
      }

      if (!res.ok) {
        if (res.status === 429) {
          triggerIsland({
            title: 'Security Alert',
            subtitle: 'Rate limit exceeded. Too many requests.',
            color: '#ef4444',
            duration: 4000
          });
        } else if (res.status === 403) {
          triggerIsland({
            title: 'Unauthorized',
            subtitle: 'Invalid session. Please refresh.',
            color: '#ef4444',
            duration: 4000
          });
        } else if (res.status === 502 || res.status === 504) {
          triggerIsland({
            title: 'API Server Offline',
            subtitle: 'Backend service returned 502 Bad Gateway.',
            color: '#f59e0b',
            duration: 4000
          });
        }

        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Request failed with status ${res.status}`);
      }

      if (!res.body) throw new Error('Response body is null');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let isFirstChunk = true;
      let finalText = '';
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // Keep partial line in buffer
        
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          
          const dataStr = line.slice(6).trim();
          if (dataStr === '[DONE]') continue;
          
          try {
            const data = JSON.parse(dataStr);
            if (data.type === 'step') {
              if (isFirstChunk) {
                setIsLoading(false);
                isFirstChunk = false;
              }
              setMessages(prev => {
                const updated = [...prev];
                const lastIdx = updated.length - 1;
                if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                  updated[lastIdx] = {
                    ...updated[lastIdx],
                    steps: [...(updated[lastIdx].steps || []), data.step]
                  };
                }
                return updated;
              });
            } else if (data.type === 'agent') {
              setMessages(prev => {
                const updated = [...prev];
                const lastIdx = updated.length - 1;
                if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                  updated[lastIdx] = {
                    ...updated[lastIdx],
                    agentName: data.name
                  };
                }
                return updated;
              });
            } else if (data.type === 'telemetry') {
              setMessages(prev => {
                const updated = [...prev];
                const lastIdx = updated.length - 1;
                if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                  updated[lastIdx] = {
                    ...updated[lastIdx],
                    persona: data.persona,
                    topScore: data.topScore,
                    sources: data.sources || updated[lastIdx].sources
                  };
                }
                return updated;
              });
            } else if (data.type === 'sources') {
              setMessages(prev => {
                const updated = [...prev];
                const lastIdx = updated.length - 1;
                if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                  updated[lastIdx] = {
                    ...updated[lastIdx],
                    sources: data.sources
                  };
                }
                return updated;
              });
            } else if (data.type === 'token') {
              finalText += data.token;
              
              if (isFirstChunk) {
                setIsLoading(false);
                isFirstChunk = false;
              }
              
              setMessages(prev => {
                const updated = [...prev];
                const lastIdx = updated.length - 1;
                if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                  const cleanedStreamContent = finalText.replace(/\[NAVIGATE:\s*[a-zA-Z0-9_\-]+(?::\s*[^\]]+)?\]/gi, '');
                  updated[lastIdx] = {
                    ...updated[lastIdx],
                    content: cleanedStreamContent
                  };
                }
                return updated;
              });
            }
          } catch (e) {
            // Ignore malformed JSON chunks
          }
        }
      }

      // Clean raw NAVIGATE tokens from final displayed message content
      const cleanDisplayContent = finalText.replace(/\[NAVIGATE:\s*[a-zA-Z0-9_\-]+(?::\s*[^\]]+)?\]/gi, '').trim();

      setMessages(prev => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
          updated[lastIdx] = {
            ...updated[lastIdx],
            content: cleanDisplayContent
          };
        }
        return updated;
      });

      if (aiVoice) {
        speakText(finalText);
      }
      if (telemetrySid) {
        supabase.from('chat_messages').insert([{ id: generateUUID(), session_id: telemetrySid, role: 'assistant', content: cleanDisplayContent }]).then();
      }

      // 🎬 Screen Director: detect [NAVIGATE:sectionId] or [NAVIGATE:sectionId:keyword] 🎬
      const navMatch = finalText.match(/\[NAVIGATE:\s*([a-zA-Z0-9_\-]+)(?::\s*([^\]]+))?\]/i);
      
      if (navMatch && aiAutoNav) {
        const targetSection = navMatch[1].toLowerCase().trim();
        const keyword = navMatch[2] ? navMatch[2].trim() : targetSection;
        const validSections = ['home','about','skills','projects','education','experience','certifications','contact','resume'];

        if (targetSection === 'resume') {
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('open-resume'));
            window.dispatchEvent(new CustomEvent('navigate-section', {
              detail: { section: 'resume', highlight: true, keyword: 'download' }
            }));
            triggerIsland({
              title: 'Opening Resume Previewer',
              subtitle: 'Sujith_Thota_Resume.pdf',
              icon: <FileText size={15} />,
              color: '#10b981',
              duration: 2800
            });
          }, 350);
        } else if (validSections.includes(targetSection)) {
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('navigate-section', {
              detail: { section: targetSection, highlight: true, keyword }
            }));
            triggerIsland({
              title: `Navigating to ${targetSection.toUpperCase()}`,
              subtitle: `Highlighting "${keyword}"`,
              icon: <Zap size={15} />,
              color: '#3b82f6',
              duration: 2800
            });
          }, 350);
        }
      }

    } catch (err) {
      console.error('Chat error:', err);
      setHasError(true);
      setMessages(prev => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
          updated[lastIdx] = {
            ...updated[lastIdx],
            content: "Sorry, I ran into an issue retrieving information. Please try again! 🙏",
            isError: true,
            steps: ['✗ Connection failed']
          };
        } else {
          updated.push({
            role: 'assistant',
            content: "Sorry, I ran into an issue. Please try again! 🙏",
            isError: true,
            steps: ['✗ Connection failed'],
            isThinkingExpanded: false
          });
        }
        return updated;
      });
    } finally {
      setIsLoading(false);
      if (typeof setAiStatus === 'function') setAiStatus('idle');
    }
  };

  const sendMessageRef = useRef(sendMessage);
  useEffect(() => {
    sendMessageRef.current = sendMessage;
  });

  useEffect(() => {
    const handleTrigger = (e) => {
      createTelemetrySession();
      const query = e.detail?.query || 'How can I contact you?';
      setIsOpen(true);
      setTimeout(() => {
        sendMessageRef.current?.(query);
      }, 400); // Wait 400ms for slide open transition
    };

    window.addEventListener('trigger-chatbot', handleTrigger);
    return () => window.removeEventListener('trigger-chatbot', handleTrigger);
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const resetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setHasError(false);
    setInput('');
    localStorage.removeItem('atom-ai-memory');
  };

  if (!isWidgetEnabled) return null;

  return createPortal(
    <>
      <style>{`
        /* ============== CHATBOT STYLES ============== */
        .chatbot-fab {
          position: fixed;
          bottom: 28px;
          right: 28px;
          z-index: 9999;
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: var(--text-primary);
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          color: var(--bg-primary);
        }
        .chatbot-fab:hover {
          transform: scale(1.1) translateY(-2px);
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.25);
        }
        [data-theme="dark"] .chatbot-fab {
          box-shadow: 0 4px 20px rgba(255, 255, 255, 0.15);
        }
        [data-theme="dark"] .chatbot-fab:hover {
          box-shadow: 0 8px 30px rgba(255, 255, 255, 0.25);
        }
        .chatbot-fab-ping {
          position: absolute;
          top: -2px;
          right: -2px;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #22c55e;
          border: 2px solid #fff;
          animation: fabPing 2s infinite;
        }
        @keyframes fabPing {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.7; }
        }

        .chatbot-panel {
          position: fixed;
          bottom: 96px;
          right: 28px;
          z-index: 9999;
          width: 380px;
          max-height: 580px;
          background: var(--bg-secondary, #fff);
          backdrop-filter: blur(var(--modal-card-blur, 16px));
          -webkit-backdrop-filter: blur(var(--modal-card-blur, 16px));
          border-radius: 24px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.15);
          border: 1px solid rgba(128,128,128,0.2);
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        [data-theme="dark"] .chatbot-panel {
          box-shadow: 0 20px 60px rgba(0,0,0,0.5);
          border-color: rgba(255,255,255,0.08);
        }

        /* Header */
        .chatbot-header {
          padding: 14px 16px 12px;
          background: var(--text-primary);
          display: flex;
          flex-direction: column;
          gap: 10px;
          flex-shrink: 0;
        }
        .chatbot-header-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          min-width: 0;
        }
        .chatbot-header-identity {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
          flex: 1;
        }
        .chatbot-header-avatar {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.12);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: var(--bg-primary);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .chatbot-header-text {
          min-width: 0;
          flex: 1;
        }
        .chatbot-header-name {
          font-size: 15px;
          font-weight: 700;
          color: var(--bg-primary);
          margin: 0;
          line-height: 1.25;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .chatbot-header-status {
          font-size: 11.5px;
          color: var(--bg-primary);
          opacity: 0.75;
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 2px;
          line-height: 1.2;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .chatbot-online-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #4ade80;
          animation: fabPing 2s infinite;
          flex-shrink: 0;
        }
        .chatbot-header-actions {
          display: flex;
          align-items: center;
          gap: 4px;
          flex-shrink: 0;
        }
        .chatbot-header-btn {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          background: transparent;
          border: none;
          color: var(--bg-primary);
          opacity: 0.85;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
          padding: 0;
        }
        .chatbot-header-btn:hover {
          background: rgba(255, 255, 255, 0.15);
          opacity: 1;
        }
        .chatbot-header-btn.active {
          background: rgba(16, 185, 129, 0.2);
          opacity: 1;
        }

        .chatbot-header-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding-top: 2px;
        }
        .chatbot-meta-badge {
          font-size: 11.5px;
          font-weight: 600;
          padding: 4px 10px;
          border-radius: 12px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border: none;
          line-height: 1.3;
          transition: all 0.15s ease;
        }
        .chatbot-meta-credits {
          background: rgba(255, 255, 255, 0.1);
          color: var(--bg-primary);
          border: 1px solid rgba(255, 255, 255, 0.12);
        }
        .chatbot-meta-credits.warning {
          background: rgba(245, 158, 11, 0.2);
          color: #fbbf24;
          border-color: rgba(245, 158, 11, 0.35);
        }
        .chatbot-meta-credits.danger {
          background: rgba(239, 68, 68, 0.2);
          color: #fca5a5;
          border-color: rgba(239, 68, 68, 0.35);
        }
        .chatbot-meta-mode-btn {
          background: #ffffff;
          color: #0f172a;
          cursor: pointer;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
          border: 1px solid rgba(255, 255, 255, 0.3);
        }
        .chatbot-meta-mode-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 3px 8px rgba(0, 0, 0, 0.22);
        }

        .chatbot-clear-btn {
          padding: 5px 10px;
          border-radius: 12px;
          background: rgba(128,128,128,0.15);
          border: 1px solid rgba(128,128,128,0.1);
          color: var(--bg-primary);
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 600;
          transition: all 0.2s;
        }
        .chatbot-clear-btn:hover { 
          background: rgba(128,128,128,0.25); 
          transform: translateY(-1px);
        }

        /* Messages */
        .chatbot-messages {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          scroll-behavior: smooth;
        }
        .chatbot-messages::-webkit-scrollbar { width: 4px; }
        .chatbot-messages::-webkit-scrollbar-thumb { background: rgba(128,128,128,0.3); border-radius: 2px; }

        .chat-message-row {
          display: flex;
          gap: 8px;
          align-items: flex-end;
        }
        .chat-message-row.user { flex-direction: row-reverse; }

        .chat-avatar {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.1);
          color: var(--text-primary);
          flex-shrink: 0;
          position: relative;
        }
        .chat-avatar.bot {
          color: var(--bg-primary);
        }
        .chat-avatar.user {
          background: #f3f4f6;
          color: #374151;
        }
        [data-theme="dark"] .chat-avatar.user {
          background: #374151;
          color: #e5e7eb;
        }

        .chat-bubble {
          max-width: 82%;
          padding: 12px 16px;
          border-radius: 18px;
          font-size: 14px;
          line-height: 1.6;
          word-break: break-word;
          position: relative;
        }
        .chat-bubble.bot {
          background: rgba(255, 255, 255, 0.7);
          color: #1e293b;
          backdrop-filter: blur(var(--glass-blur, 12px)) saturate(180%);
          -webkit-backdrop-filter: blur(var(--glass-blur, 12px)) saturate(180%);
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-bottom-left-radius: 4px;
        }
        
        /* Terminal Mode Styling */
        .chat-bubble.bot.terminal-mode {
          background: rgba(15, 23, 42, 0.95) !important;
          border: 1px solid rgba(20, 184, 166, 0.3) !important;
          color: #14b8a6 !important;
          font-family: 'Fira Code', 'SFMono-Regular', Consolas, monospace !important;
          box-shadow: inset 0 0 12px rgba(20, 184, 166, 0.05) !important;
        }
        .chat-bubble.bot.terminal-mode p, 
        .chat-bubble.bot.terminal-mode li {
          color: #14b8a6 !important;
        }
        .chat-bubble.bot.terminal-mode code {
          background: rgba(20, 184, 166, 0.1) !important;
          color: #5eead4 !important;
        }
        [data-theme="dark"] .chat-bubble.bot {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255,255,255,0.1);
          box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        }
        @media (max-width: 900px) {
          .chat-bubble.bot {
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            background: rgba(255, 255, 255, 0.94);
          }
          [data-theme="dark"] .chat-bubble.bot {
            background: rgba(28, 30, 36, 0.94);
          }
        }
        .chat-bubble.user {
          background: var(--text-primary);
          color: var(--bg-primary);
          border-bottom-right-radius: 6px;
        }
        .chat-bubble.error {
          background: #fef2f2;
          color: #991b1b;
          border-color: #fecaca;
        }
        [data-theme="dark"] .chat-bubble.error {
          background: rgba(220,38,38,0.1);
          color: #fca5a5;
        }

        /* Markdown Styling */
        .markdown-body p { margin-bottom: 0.75em; }
        .markdown-body p:last-child { margin-bottom: 0; }
        .markdown-body ul, .markdown-body ol { margin-bottom: 0.75em; padding-left: 1.5em; }
        .markdown-body li { margin-bottom: 0.25em; }
        .markdown-body strong { font-weight: 700; color: #3b82f6; }
        [data-theme="dark"] .markdown-body strong { color: #60a5fa; }
        .inline-code {
          background: rgba(128,128,128,0.15);
          padding: 0.15em 0.3em;
          border-radius: 4px;
          font-family: monospace;
          font-size: 0.9em;
          color: #e83e8c;
        }
        [data-theme="dark"] .inline-code { color: #f472b6; }
        
        .code-block-wrapper {
          margin: 12px 0;
          border-radius: 8px;
          overflow: hidden;
          background: #1e1e1e;
          border: 1px solid rgba(255,255,255,0.1);
        }
        .code-block-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #2d2d2d;
          padding: 4px 12px;
          font-size: 11px;
          color: #a0a0a0;
          font-family: monospace;
          text-transform: uppercase;
        }
        .code-copy-btn {
          background: transparent;
          border: none;
          color: #a0a0a0;
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          transition: 0.2s;
        }
        .code-copy-btn:hover {
          background: rgba(255,255,255,0.1);
          color: #fff;
        }
        
        .native-code-pre {
          margin: 0;
          padding: 12px;
          overflow-x: auto;
          background: #1e1e1e;
        }
        
        .native-code {
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          font-size: 12.5px;
          color: #e5e7eb;
          white-space: pre;
        }

        /* Sentient Indicator */
        .sentient-indicator {
          position: relative;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 4px;
        }
        .sentient-core {
          width: 12px;
          height: 12px;
          background: var(--primary-blue, #3b82f6);
          border-radius: 50%;
          box-shadow: 0 0 15px rgba(59,130,246,0.8);
          z-index: 2;
        }
        .sentient-ring {
          position: absolute;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          border: 1px solid rgba(59,130,246,0.4);
          border-top-color: transparent;
          border-bottom-color: transparent;
          z-index: 1;
        }
        .sentient-ring-2 {
          width: 32px;
          height: 32px;
          border: 1px solid rgba(16,185,129,0.3);
          border-left-color: transparent;
          border-right-color: transparent;
        }

        /* ── Suggestions Section ─────────────────────────────── */
        .chatbot-suggestions-section {
          border-top: 1px solid rgba(139,92,246,0.1);
          padding: 10px 0 10px;
          background: transparent;
        }
        [data-theme="light"] .chatbot-suggestions-section {
          border-top-color: rgba(99,102,241,0.1);
        }
        .chatbot-suggestions-label {
          padding: 0 16px 7px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(139,92,246,0.5);
        }
        [data-theme="light"] .chatbot-suggestions-label {
          color: rgba(99,102,241,0.45);
        }
        .chatbot-suggestions-scroll-wrap {
          position: relative;
        }
        /* Right-fade gradient hinting at more chips */
        .chatbot-suggestions-scroll-wrap::after {
          content: '';
          position: absolute;
          top: 0; right: 0;
          width: 48px; height: 100%;
          background: linear-gradient(to right, transparent, var(--bg-primary, #fff));
          pointer-events: none;
          z-index: 2;
        }
        [data-theme="dark"] .chatbot-suggestions-scroll-wrap::after {
          background: linear-gradient(to right, transparent, #1a1a2e);
        }
        .chatbot-suggestions {
          padding: 2px 40px 2px 16px;
          display: flex;
          flex-wrap: nowrap;
          overflow-x: auto;
          gap: 7px;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
        }
        .chatbot-suggestions::-webkit-scrollbar { display: none; }
        .suggestion-chip {
          padding: 6px 14px;
          border-radius: 100px;
          font-size: 12px;
          font-weight: 600;
          border: 1px solid rgba(139,92,246,0.28);
          background: rgba(139,92,246,0.08);
          color: rgba(139,92,246,0.92);
          cursor: pointer;
          transition: all 0.18s ease;
          white-space: nowrap;
          flex-shrink: 0;
          letter-spacing: 0.01em;
          font-family: inherit;
          line-height: 1.4;
        }
        [data-theme="light"] .suggestion-chip {
          border-color: rgba(99,102,241,0.22);
          background: rgba(99,102,241,0.06);
          color: rgba(79,70,229,0.9);
        }
        .suggestion-chip:hover:not(:disabled) {
          background: linear-gradient(135deg, rgba(139,92,246,0.2), rgba(99,102,241,0.12));
          border-color: rgba(139,92,246,0.55);
          color: #c4b5fd;
          transform: translateY(-1px);
          box-shadow: 0 4px 14px rgba(139,92,246,0.2);
        }
        [data-theme="light"] .suggestion-chip:hover:not(:disabled) {
          background: linear-gradient(135deg, rgba(99,102,241,0.12), rgba(79,70,229,0.07));
          border-color: rgba(99,102,241,0.48);
          color: #3730a3;
          box-shadow: 0 4px 14px rgba(99,102,241,0.15);
        }
        .suggestion-chip:active:not(:disabled) {
          transform: scale(0.96);
        }
        .suggestion-chip:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        /* ── AI Disclaimer Banner ─────────────────────────────── */
        .ai-disclaimer-banner {
          width: 100%;
          background: rgba(245, 158, 11, 0.1);
          border-bottom: 1px solid rgba(245, 158, 11, 0.2);
        }
        [data-theme="dark"] .ai-disclaimer-banner {
          background: rgba(251, 191, 36, 0.08);
          border-bottom-color: rgba(251, 191, 36, 0.18);
        }
        .ai-disclaimer-content {
          padding: 8px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .ai-disclaimer-text {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 11.5px;
          font-weight: 500;
          color: #d97706;
          line-height: 1.35;
        }
        [data-theme="dark"] .ai-disclaimer-text {
          color: #fbbf24;
        }
        .ai-disclaimer-icon {
          flex-shrink: 0;
          color: #d97706;
        }
        [data-theme="dark"] .ai-disclaimer-icon {
          color: #fbbf24;
        }
        .ai-disclaimer-close {
          background: transparent;
          border: none;
          color: #d97706;
          opacity: 0.7;
          cursor: pointer;
          padding: 2px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 0.15s ease;
        }
        [data-theme="dark"] .ai-disclaimer-close {
          color: #fbbf24;
        }
        .ai-disclaimer-close:hover {
          opacity: 1;
          background: rgba(245, 158, 11, 0.15);
        }

        /* Input bar */
        .chatbot-input-bar {
          padding: 12px 16px;
          border-top: 1px solid rgba(128,128,128,0.1);
          background: transparent;
        }
        
        .chatbot-input-wrapper {
          display: flex;
          align-items: center;
          background: var(--bg-primary, #f9fafb);
          border: 1px solid rgba(128,128,128,0.2);
          border-radius: 24px;
          padding: 4px 4px 4px 16px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .chatbot-input-wrapper:focus-within {
          border-color: var(--text-primary);
        }
        [data-theme="dark"] .chatbot-input-wrapper {
          background: rgba(255,255,255,0.03);
          border-color: rgba(255,255,255,0.1);
        }
        
        .chatbot-input {
          flex: 1;
          border: none;
          background: transparent;
          color: var(--text-primary);
          outline: none !important;
          box-shadow: none !important;
          font-size: 13.5px;
          font-family: inherit;
          padding: 8px 8px 8px 0;
        }
        .chatbot-input:focus {
          outline: none !important;
          box-shadow: none !important;
          border: none !important;
        }
        
        .chatbot-send-btn {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: var(--text-primary);
          border: none;
          color: var(--bg-primary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: all 0.2s;
        }
        .chatbot-send-btn:hover:not(:disabled) {
          transform: scale(1.05);
        }
        .chatbot-send-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
          background: rgba(128,128,128,0.3);
          color: var(--text-primary);
        }

        /* Powered by */
        .chatbot-footer {
          text-align: center;
          font-size: 11px;
          color: var(--text-secondary);
          padding: 6px 12px 10px;
          opacity: 0.6;
        }

        /* Mobile Slide-Up Bar */
        @media (max-width: 900px) {
          .chatbot-panel {
            right: 0;
            left: 0;
            bottom: 0;
            width: 100%;
            height: 88dvh;
            max-height: 88dvh;
            border-bottom-left-radius: 0;
            border-bottom-right-radius: 0;
            border-top-left-radius: 28px;
            border-top-right-radius: 28px;
            z-index: 999999;
            box-shadow: 0 -10px 40px rgba(0,0,0,0.3);
            border-bottom: none;
            border-left: none;
            border-right: none;
          }
          .chatbot-fab {
            bottom: 20px;
            right: 20px;
          }
        }
        /* GenUI */
        .genui-card {
          margin-top: 10px;
          background: var(--bg-primary);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 12px;
          overflow: hidden;
          position: relative;
        }
        .genui-glow {
          position: absolute; top: -20px; right: -20px; width: 60px; height: 60px;
          background: rgba(59,130,246,0.15); filter: blur(20px); border-radius: 50%;
        }
        
        .mic-btn {
          width: 32px; height: 32px; border-radius: 50%;
          background: transparent; border: none; color: var(--text-secondary);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: all 0.2s; margin-right: 4px;
        }
        .mic-btn:hover { color: var(--text-primary); background: rgba(128,128,128,0.1); }
        .mic-btn.recording { color: #ef4444; background: rgba(239,68,68,0.1); animation: pulseRecord 1.5s infinite; }
        @keyframes pulseRecord { 0% { transform: scale(1); } 50% { transform: scale(1.1); } 100% { transform: scale(1); } }
        
        .voice-visualizer {
          flex: 1; display: flex; align-items: center; gap: 12px; padding: 0 8px;
        }
        .voice-waves {
          display: flex; align-items: center; gap: 3px; height: 28px;
        }
        .voice-bar {
          width: 4px; background: #ef4444; border-radius: 4px;
        }
        .voice-text {
          font-size: 13px; font-weight: 500; color: #ef4444; animation: fadePulse 1.5s infinite;
        }
        @keyframes fadePulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
        
        .attachment-preview {
          position: relative; height: 36px; padding: 2px; border-radius: 6px; border: 1px solid var(--border-color);
          display: flex; align-items: center; justify-content: center; background: var(--bg-primary); margin-right: 8px;
        }
        .attachment-img {
          height: 100%; border-radius: 4px; object-fit: cover;
        }
        .attachment-remove {
          position: absolute; top: -6px; right: -6px; width: 16px; height: 16px; border-radius: 50%;
          background: #ef4444; color: #fff; border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
        }
      `}</style>

      {/* Generative UI Inline Components */}
      {(() => {
        const GenUISkills = () => (
          <div className="genui-card">
            <div className="genui-glow" style={{ background: 'rgba(16,185,129,0.15)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(16,185,129,0.1)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Cpu size={14} /></div>
              <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>Interactive Skills</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {['Python (92%)', 'TensorFlow', 'Pandas', 'React', 'FastAPI'].map(s => (
                <span key={s} style={{ fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '12px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>{s}</span>
              ))}
            </div>
          </div>
        );

        const GenUIProjects = () => (
          <div className="genui-card">
            <div className="genui-glow" style={{ background: 'rgba(59,130,246,0.15)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Layers size={14} /></div>
              <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>Top Projects</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', fontSize: '11px', color: 'var(--text-primary)' }}>
                <strong>SMS Finance Analyzer</strong> • RAG Pipeline & Fraud Detection
              </div>
              <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', fontSize: '11px', color: 'var(--text-primary)' }}>
                <strong>Financial Sentiment</strong> • FinBERT LLM Fine-Tuning
              </div>
            </div>
          </div>
        );

        // ... we assign these to the main component scope automatically via lexical scope
        return null;
      })()}
      {!isMobile && (
        <motion.button
          className="chatbot-fab"
          drag={false}
          animate={isOpen ? { x: 0, y: 0 } : undefined}
          onClick={() => setIsOpen(o => !o)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          aria-label="Open AI Chat"
        >
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.span key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                <X size={22} />
              </motion.span>
            ) : (
              <motion.span key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                <Atom size={22} />
              </motion.span>
            )}
          </AnimatePresence>
          {!isOpen && <div className="chatbot-fab-ping" />}
        </motion.button>
      )}

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Mobile Backdrop */}
            {isMobile && (
              <motion.div
                className="chatbot-mobile-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsOpen(false)}
                style={{
                  position: 'fixed', inset: 0,
                  background: 'rgba(0,0,0,0.4)',
                  backdropFilter: 'blur(var(--glass-blur, 12px))',
                  zIndex: 999998
                }}
              />
            )}
            <motion.div
              className="chatbot-panel"
              initial={isMobile ? { opacity: 0, y: '100%' } : { opacity: 0, y: 20, scale: 0.95 }}
              animate={isMobile ? { opacity: 1, y: 0 } : { opacity: 1, y: 0, scale: 1 }}
              exit={isMobile ? { opacity: 0, y: '100%' } : { opacity: 0, y: 20, scale: 0.95 }}
              transition={
                isMobile 
                  ? { type: 'spring', damping: 30, stiffness: 350 }
                  : { type: 'spring', damping: 25, stiffness: 300 }
              }
            >
              {isMobile && (
                <div style={{ width: '100%', display: 'flex', justifyContent: 'center', paddingTop: '12px', paddingBottom: '4px', background: 'var(--text-primary)' }}>
                  <div style={{ width: '40px', height: '5px', borderRadius: '4px', background: 'var(--bg-primary)', opacity: 0.4 }} />
                </div>
              )}
              {/* Header */}
              <div className="chatbot-header">
                {/* Row 1: Identity & Action Buttons */}
                <div className="chatbot-header-top">
                  <div className="chatbot-header-identity">
                    <div className="chatbot-header-avatar">
                      <Bot size={18} />
                    </div>
                    <div className="chatbot-header-text">
                      <p className="chatbot-header-name">Ask Sujith AI</p>
                      <div className="chatbot-header-status">
                        <div className="chatbot-online-dot" />
                        <span>{isLoading ? 'Retrieving Voyage AI & Reasoning...' : 'Voyage AI RAG • Groq Llama 3.3'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="chatbot-header-actions">
                    <button 
                      onClick={() => setAiVoice(!aiVoice)} 
                      className={`chatbot-header-btn ${aiVoice ? 'active' : ''}`} 
                      title={aiVoice ? "Mute Voice" : "Enable Voice"}
                      type="button"
                    >
                      {aiVoice ? <Volume2 size={16} color="#10b981" /> : <VolumeX size={16} />}
                    </button>
                    <button 
                      onClick={handleClearChat} 
                      className="chatbot-header-btn" 
                      title="Clear Chat"
                      type="button"
                    >
                      <RotateCcw size={16} />
                    </button>
                    <button 
                      onClick={() => setIsOpen(false)} 
                      className="chatbot-header-btn" 
                      aria-label="Close Chat"
                      type="button"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {/* Row 2: Credit Badge & Persona Selector */}
                <div className="chatbot-header-meta">
                  {isRateLimitEnabled ? (
                    <span
                      className={`chatbot-meta-badge chatbot-meta-credits ${isRateLimited ? 'danger' : remainingQueries <= 3 ? 'warning' : ''}`}
                      title={`${usedQueries}/${maxQueriesPerHour} questions used this hour`}
                    >
                      <Zap size={11} />
                      <span>{remainingQueries}/{maxQueriesPerHour}</span>
                    </span>
                  ) : (
                    <span className="chatbot-meta-badge chatbot-meta-credits">
                      <Zap size={11} />
                      <span>20/20</span>
                    </span>
                  )}

                  <button
                    onClick={() => setShowPersonaMenu(prev => !prev)}
                    className="chatbot-meta-badge chatbot-meta-mode-btn"
                    style={{ color: activePersonaObj.color || '#059669' }}
                    title="Click to switch persona perspective (Recruiter / Developer / Founder / Visitor)"
                    type="button"
                  >
                    {activePersonaObj.icon && <activePersonaObj.icon size={13} strokeWidth={2.2} />}
                    <span>{activePersonaObj.label || activePersonaObj.badge || 'Developer'}</span>
                    <ChevronDown size={12} strokeWidth={2.2} />
                  </button>
                </div>
              </div>

            {/* AI Disclaimer Banner */}
            <AnimatePresence>
              {!isDisclaimerDismissed && (
                <motion.div
                  className="ai-disclaimer-banner"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="ai-disclaimer-content">
                    <div className="ai-disclaimer-text">
                      <Bot size={13} className="ai-disclaimer-icon" />
                      <span>This is an AI assistant. It can make mistakes.</span>
                    </div>
                    <button
                      onClick={handleDismissDisclaimer}
                      className="ai-disclaimer-close"
                      aria-label="Dismiss disclaimer"
                      type="button"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 🎯 Redesigned Interactive Perspective / Role Bottom Sheet 🎯 */}
            <AnimatePresence>
              {(!hasChosenPersona || showPersonaMenu) && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'rgba(15, 23, 42, 0.45)',
                    backdropFilter: 'blur(4px)',
                    WebkitBackdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'flex-end',
                    zIndex: 50,
                  }}
                  onClick={() => {
                    if (hasChosenPersona) setShowPersonaMenu(false);
                  }}
                >
                  <motion.div
                    initial={{ y: '100%', opacity: 0.6 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: '100%', opacity: 0 }}
                    transition={{ type: 'spring', damping: 28, stiffness: 340 }}
                    style={{
                      width: '100%',
                      backgroundColor: 'var(--bg-primary, #ffffff)',
                      borderTopLeftRadius: '24px',
                      borderTopRightRadius: '24px',
                      borderTop: '1px solid var(--border-color, #e2e8f0)',
                      padding: '16px 16px 20px',
                      boxShadow: '0 -10px 30px rgba(0, 0, 0, 0.12)',
                      boxSizing: 'border-box',
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Header Row */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <p style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: 'var(--text-primary, #0f172a)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Zap size={14} color="#8b5cf6" />
                        <span>Select your perspective</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (hasChosenPersona) setShowPersonaMenu(false);
                          else handleSelectPersona(persona || 'general');
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-secondary, #94a3b8)',
                          cursor: 'pointer',
                          padding: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '6px',
                        }}
                        aria-label="Close"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {/* 2x2 Grid of Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      {ROLES.map((r) => {
                        const isSelected = (persona === r.id) || (persona === 'general' && r.id === 'visitor') || (persona === 'visitor' && r.id === 'general');
                        const a = ACCENTS[r.accent];
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => handleSelectPersona(r.id)}
                            style={{
                              textAlign: 'left',
                              borderRadius: '16px',
                              border: isSelected ? `2px solid ${a.borderColor}` : '1px solid var(--border-color, #e2e8f0)',
                              backgroundColor: isSelected ? a.activeBg : 'var(--bg-secondary, #ffffff)',
                              padding: '12px',
                              cursor: 'pointer',
                              boxShadow: isSelected ? `0 0 0 2px ${a.ringColor}` : 'none',
                              transition: 'all 0.18s ease',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-start',
                            }}
                          >
                            <div
                              style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '8px',
                                backgroundColor: a.chipBg,
                                color: a.chipText,
                              }}
                            >
                              <r.icon size={14} />
                            </div>
                            <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: 'var(--text-primary, #0f172a)', lineHeight: 1.2 }}>
                              {r.label}
                            </p>
                            <p style={{ margin: '2px 0 4px', fontSize: '10.5px', color: 'var(--text-secondary, #94a3b8)', fontWeight: 500 }}>
                              {r.sub}
                            </p>
                            <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted, #64748b)', lineHeight: 1.35 }}>
                              {r.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages */}
            <div className="chatbot-messages">
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  className={`chat-message-row ${msg.role === 'user' ? 'user' : ''}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className={`chat-avatar ${msg.role === 'user' ? 'user' : 'bot'}`}>
                    {msg.role === 'user' ? <User size={14} /> : <Atom size={14} />}
                    {msg.role === 'assistant' && isSpeaking && i === messages.length - 1 && (
                      <div className="speaking-wave">
                        <span style={{ animationDelay: '0s' }}></span>
                        <span style={{ animationDelay: '0.2s' }}></span>
                        <span style={{ animationDelay: '0.4s' }}></span>
                      </div>
                    )}
                  </div>
                  <div className={`chat-bubble ${msg.role === 'user' ? 'user' : 'bot'} ${msg.isError ? 'error' : ''} ${aiTerminalMode ? 'terminal-mode' : ''}`}>
                    
                    {/* RAG Thinking Steps */}
                    {aiShowThoughts && msg.steps && msg.steps.length > 0 && (
                      <ThoughtTrace steps={msg.steps} />
                    )}
                    
                    {msg.image && (
                      <div style={{ marginBottom: '8px' }}>
                        <img src={msg.image} alt="User attachment" style={{ maxWidth: '100%', borderRadius: '8px' }} />
                      </div>
                    )}
                    
                    {msg.role === 'assistant' && !msg.content && i === messages.length - 1 && isLoading ? (
                      <div className="sentient-indicator">
                        <motion.div 
                          className="sentient-core"
                          style={{ filter: 'blur(2px)' }}
                          animate={{ scale: [1, 1.25, 1], rotate: [0, 180, 360], opacity: [0.7, 1, 0.7] }}
                          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                        />
                        <motion.div 
                          className="sentient-ring"
                          animate={{ rotate: [360, 0] }}
                          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                        />
                        <motion.div 
                          className="sentient-ring sentient-ring-2"
                          animate={{ rotate: [0, 360], scale: [1, 1.1, 1] }}
                          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      </div>
                    ) : (
                      <div className="chat-bubble-text markdown-body">
                        {msg.role === 'assistant' ? (
                          (() => {
                            let displayContent = msg.content || '';
                            let bentoData = null;
                            const bentoMatch = displayContent.match(/\[BENTO_START\]([\s\S]*?)\[BENTO_END\]/);
                            if (bentoMatch) {
                              try { bentoData = JSON.parse(bentoMatch[1]); } catch (e) {}
                              displayContent = displayContent.replace(/\[BENTO_START\][\s\S]*?\[BENTO_END\]/, '');
                            }
                            displayContent = displayContent
                              .replace(/\[RENDER_SKILLS\]|\[RENDER_PROJECTS\]/g, '')
                              .replace(/\[NAVIGATE:[a-z]+:[^\]]*\]/gi, '')
                              .trim();

                            return (
                              <>
                                <ReactMarkdown
                                  components={{
                                    code({node, inline, className, children, ...props}) {
                                      const match = /language-(\w+)/.exec(className || '');
                                      return !inline ? (
                                        <div className="code-block-wrapper">
                                          <div className="code-block-header">
                                            <span className="code-lang">{match ? match[1] : 'code'}</span>
                                            <button className="code-copy-btn" onClick={() => navigator.clipboard.writeText(String(children))} title="Copy Code">
                                              <Copy size={12} />
                                            </button>
                                          </div>
                                          <pre className="native-code-pre">
                                            <code className="native-code" {...props}>
                                              {String(children).replace(/\n$/, '')}
                                            </code>
                                          </pre>
                                        </div>
                                      ) : (
                                        <code className="inline-code" {...props}>
                                          {children}
                                        </code>
                                      );
                                    }
                                  }}
                                >
                                  {displayContent}
                                </ReactMarkdown>
                                
                                {/* Generative UI Components */}
                                {msg.content.includes('[RENDER_SKILLS]') && <SkillChart />}
                                {msg.content.includes('[RENDER_PROJECTS]') && <ProjectCarousel />}
                                {bentoData && <BentoBox data={bentoData} />}
                              </>
                            );
                          })()
                        ) : (
                          msg.content
                        )}
                      </div>
                    )}

                    {/* RAG Faithfulness Inspector */}
                    {msg.role === 'assistant' && msg.content && (
                      <RagFaithfulnessInspector
                        sources={msg.sources}
                        topScore={msg.topScore || 0.95}
                        content={msg.content}
                      />
                    )}

                    {msg.role === 'assistant' && (
                      <div className="chat-bubble-actions">
                        <span className="actions-model-tag">{msg.agentName || 'Llama 3.3 (RAG)'}</span>
                        {msg.content && (
                          <button 
                            className="action-btn copy-btn"
                            onClick={() => handleCopy(msg.content, i)}
                            title="Copy reply"
                            type="button"
                          >
                            {copiedIndex === i ? <Check size={11} className="copied-check" /> : <Copy size={11} />}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}


              <div ref={messagesEndRef} />
            </div>

            {/* Suggestions — dynamically tailored to active perspective */}
            <div className="chatbot-suggestions-section">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', padding: '0 2px' }}>
                <p className="chatbot-suggestions-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: 0, fontSize: '11px', fontWeight: 700 }}>
                  <span style={{ color: activePersonaObj.color, display: 'inline-flex', alignItems: 'center' }}>
                    {activePersonaObj.id === 'recruiter' ? <Briefcase size={12} /> :
                     activePersonaObj.id === 'developer' ? <Code2 size={12} /> :
                     activePersonaObj.id === 'founder' ? <Rocket size={12} /> :
                     <Sparkles size={12} />}
                  </span>
                  <span>{activePersonaObj.suggestionsLabel || 'Quick questions'}</span>
                </p>
                <span
                  style={{
                    fontSize: '9.5px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '100px',
                    backgroundColor: activePersonaObj.bgColor,
                    color: activePersonaObj.color,
                    border: `1px solid ${activePersonaObj.color}35`,
                    letterSpacing: '0.02em',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {activePersonaObj.icon && <activePersonaObj.icon size={10} strokeWidth={2.2} />}
                  <span>{activePersonaObj.label || activePersonaObj.badge || 'Developer'}</span>
                </span>
              </div>
              <div className="chatbot-suggestions-scroll-wrap">
                <div className="chatbot-suggestions">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activePersonaObj.id}
                      initial={{ opacity: 0, x: 6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -6 }}
                      transition={{ duration: 0.2 }}
                      style={{ display: 'flex', gap: '6px' }}
                    >
                      {(activePersonaObj.questions || SUGGESTED_QUESTIONS).map(q => (
                        <button
                          key={q}
                          className="suggestion-chip"
                          onClick={() => sendMessage(q)}
                          disabled={isLoading}
                          title={q}
                          style={{
                            borderColor: `${activePersonaObj.color}35`,
                            transition: 'all 0.18s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = activePersonaObj.color;
                            e.currentTarget.style.boxShadow = `0 2px 10px ${activePersonaObj.color}25`;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = `${activePersonaObj.color}35`;
                            e.currentTarget.style.boxShadow = 'none';
                          }}
                        >
                          {q}
                        </button>
                      ))}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Input bar */}
            <div className="chatbot-input-bar">
              <div className="chatbot-input-wrapper">
                <button
                  className={`mic-btn ${isRecording ? 'recording' : ''}`}
                  onClick={toggleRecording}
                  title="Voice command (Siri mode)"
                  type="button"
                >
                  <Mic size={16} />
                </button>
                {isRecording ? (
                  <div className="voice-visualizer">
                    <div className="voice-waves">
                      {[...Array(6)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="voice-bar"
                          animate={{ height: ['4px', `${12 + Math.random() * 16}px`, '4px'] }}
                          transition={{ duration: 0.5 + Math.random() * 0.5, repeat: Infinity, ease: 'easeInOut', delay: i * 0.1 }}
                        />
                      ))}
                    </div>
                    <span className="voice-text">Listening...</span>
                  </div>
                ) : (
                  <>
                    <button
                      className="mic-btn"
                      onClick={() => fileInputRef.current?.click()}
                      title="Attach image for Vision AI"
                      type="button"
                    >
                      <Paperclip size={16} />
                    </button>
                    <input 
                      type="file" 
                      accept="image/*" 
                      ref={fileInputRef} 
                      style={{ display: 'none' }} 
                      onChange={handleFileChange} 
                    />
                    
                    {attachment && (
                      <div className="attachment-preview">
                        <img src={attachment.base64} alt="Attachment" className="attachment-img" />
                        <button className="attachment-remove" onClick={() => setAttachment(null)}><X size={12} /></button>
                      </div>
                    )}
                    <input
                      type="text"
                      ref={inputRef}
                      className="chatbot-input"
                      placeholder="Ask anything about Sujith..."
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      disabled={isRecording}
                    />
                  </>
                )}
                <button
                  className="chatbot-send-btn"
                  onClick={() => sendMessage()}
                  disabled={(!input.trim() && !attachment) || isLoading}
                  aria-label="Send message"
                >
                  {isLoading ? <Loader2 size={16} className="spin" style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={14} style={{ marginLeft: '1px' }} />}
                </button>
              </div>
            </div>

            <div className="chatbot-footer">✨ Powered by Groq AI · RAG Technology</div>
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
}
