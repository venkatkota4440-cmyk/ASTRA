import { ChangeEvent, FormEvent, KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  History,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Language } from '../../types';
import {
  AssistantChatResponse,
  AssistantConversation,
  AssistantMessage,
  AssistantToolName,
} from '../../types/assistant';
import { ASSISTANT_STRINGS } from '../../i18n/assistantTranslations';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant';

interface PantaMitraAssistantViewProps {
  session: Session;
  language: Language;
  onLanguageChange?: (lang: Language) => void;
}

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

export function PantaMitraAssistantView({
  session,
  language,
  onLanguageChange,
}: PantaMitraAssistantViewProps) {
  const [chatLang, setChatLang] = useState<Language>(language);
  const s = ASSISTANT_STRINGS[chatLang];

  useEffect(() => {
    setChatLang(language);
  }, [language]);

  const [conversations, setConversations] = useState<AssistantConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState('');
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    previewUrl: string;
    name: string;
  } | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);

  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [autoReadReplies, setAutoReadReplies] = useState(false);
  const [lastVoiceCaptured, setLastVoiceCaptured] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const draftInputRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inFlightRef = useRef(false);
  const chatAbortRef = useRef<AbortController | null>(null);

  const voice = useVoiceAssistant({
    language: chatLang,
    onFinalTranscript: (recognizedText) => {
      setDraft((prev) => (prev.trim() ? `${prev.trim()} ${recognizedText}` : recognizedText));
      setLastVoiceCaptured(true);
      window.setTimeout(() => draftInputRef.current?.focus(), 40);
    },
  });

  useEffect(() => {
    return () => {
      chatAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  useEffect(() => {
    const el = draftInputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [draft]);

  const loadConversations = useCallback(async () => {
    setLoadingConversations(true);
    try {
      const res = await fetch('/api/v1/assistant/conversations', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503 && data?.code === 'SCHEMA_MISSING') {
        setSchemaMissing(true);
        setConversations([]);
        return;
      }
      if (res.ok && Array.isArray(data?.conversations)) {
        setSchemaMissing(false);
        setConversations(data.conversations as AssistantConversation[]);
      }
    } catch {
      // Keep UI usable even if history fetch fails transiently
    } finally {
      setLoadingConversations(false);
    }
  }, [session.access_token]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const openConversation = async (convId: string) => {
    setError(null);
    setConfirmClear(false);
    setMobileHistoryOpen(false);
    setActiveConvId(convId);
    setLoadingMessages(true);
    try {
      const res = await fetch(
        `/api/v1/assistant/conversations/${encodeURIComponent(convId)}`,
        { headers: { Authorization: `Bearer ${session.access_token}` } }
      );
      const data = await res.json().catch(() => ({}));
      if (res.status === 503 && data?.code === 'SCHEMA_MISSING') {
        setSchemaMissing(true);
        return;
      }
      if (!res.ok) {
        setError(data?.error || s.errorGeneric);
        return;
      }
      setMessages((data?.messages ?? []) as AssistantMessage[]);
    } catch {
      setError(s.errorGeneric);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleNewConversation = () => {
    setActiveConvId(null);
    setMessages([]);
    setError(null);
    setConfirmClear(false);
    setAttachedImage(null);
    setAttachError(null);
    setMobileHistoryOpen(false);
  };

  const handleDeleteConversation = async (convId: string) => {
    setError(null);
    if (schemaMissing) {
      if (activeConvId === convId) handleNewConversation();
      return;
    }
    try {
      const res = await fetch(
        `/api/v1/assistant/conversations/${encodeURIComponent(convId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${session.access_token}` },
        }
      );
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== convId));
        if (activeConvId === convId) {
          handleNewConversation();
        }
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data?.error || s.errorGeneric);
      }
    } catch {
      setError(s.errorGeneric);
    }
  };

  const handleClearChat = async () => {
    if (activeConvId && !schemaMissing) {
      await handleDeleteConversation(activeConvId);
    } else {
      handleNewConversation();
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAttachError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIMES.has(file.type)) {
      setAttachError(s.invalidImageType);
      return;
    }
    if (file.size > MAX_BYTES) {
      setAttachError(s.imageTooLarge);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setAttachedImage({
        base64: dataUrl,
        mimeType: file.type as 'image/jpeg' | 'image/png' | 'image/webp',
        previewUrl: dataUrl,
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || inFlightRef.current) return;

    inFlightRef.current = true;
    setSending(true);
    setError(null);
    setConfirmClear(false);

    const imageSnapshot = attachedImage;
    const optimisticUser: AssistantMessage = {
      id: `opt-${Date.now()}`,
      conversation_id: activeConvId || 'draft',
      role: 'user',
      content: text,
      signed_image_url: imageSnapshot?.previewUrl ?? null,
      language: chatLang,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUser]);
    setDraft('');
    setLastVoiceCaptured(false);
    setAttachedImage(null);
    setAttachError(null);
    if (voice.isListening) {
      voice.cancelListening();
    }

    const priorHistory =
      !activeConvId || schemaMissing
        ? messages.slice(-14).map((m) => ({ role: m.role, content: m.content }))
        : undefined;

    chatAbortRef.current?.abort();
    const controller = new AbortController();
    chatAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 35_000);

    try {
      const res = await fetch('/api/v1/assistant/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          conversationId: activeConvId,
          message: text,
          language: chatLang,
          imageBase64: imageSnapshot?.base64 ?? null,
          mimeType: imageSnapshot?.mimeType ?? null,
          history: priorHistory,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as Partial<AssistantChatResponse> & {
        error?: string;
        code?: string;
      };

      if (res.status === 429 && data?.code === 'GEMINI_QUOTA_EXHAUSTED') {
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
        setDraft(text);
        setError(data?.error || s.quotaError);
        return;
      }

      if (!res.ok || !data?.assistantMessage) {
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
        setDraft(text);
        setError(data?.error || s.errorGeneric);
        return;
      }

      if (data.code === 'SCHEMA_MISSING' || data.persistenceAvailable === false) {
        setSchemaMissing(true);
      }

      if (data.conversation?.id) {
        setActiveConvId(data.conversation.id);
        setConversations((prev) => {
          const rest = prev.filter((c) => c.id !== data.conversation!.id);
          return [data.conversation!, ...rest];
        });
      }

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        {
          ...data.userMessage!,
          signed_image_url:
            data.userMessage?.signed_image_url || imageSnapshot?.previewUrl || null,
        },
        data.assistantMessage!,
      ]);

      if (autoReadReplies && voice.synthesisSupported && data.assistantMessage?.content) {
        voice.speak(data.assistantMessage.id, data.assistantMessage.content, chatLang);
      }
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      setDraft(text);
      setError(s.errorGeneric);
    } finally {
      window.clearTimeout(timeoutId);
      if (chatAbortRef.current === controller) {
        chatAbortRef.current = null;
      }
      inFlightRef.current = false;
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(draft);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(draft);
    }
  };

  const handleLanguageSwitch = (next: Language) => {
    setChatLang(next);
    onLanguageChange?.(next);
  };

  const formatTime = (iso: string) => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleTimeString(chatLang === 'te' ? 'te-IN' : 'en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatShortDate = (iso: string) => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString(chatLang === 'te' ? 'te-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
    });
  };

  const formatTools = (tools?: AssistantToolName[] | null) => {
    if (!Array.isArray(tools) || tools.length === 0) return null;
    return tools.map((t) => s.toolLabels[t] || t).join(', ');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-4"
    >
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E8EAE3] pb-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820] tracking-tight">
            {s.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#565E55] max-w-2xl">
            {s.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileHistoryOpen((v) => !v)}
            className="lg:hidden min-h-[38px] px-3 py-1.5 bg-[#FFFFFF] border border-[#E8EAE3] rounded-lg text-xs font-medium text-[#202820] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            {s.historyToggle}
          </button>

          <div
            role="group"
            aria-label={s.languageLabel}
            className="inline-flex rounded-lg border border-[#E8EAE3] bg-[#FFFFFF] overflow-hidden"
          >
            {(['en', 'te'] as Language[]).map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => handleLanguageSwitch(lng)}
                className={`min-h-[36px] px-3 text-xs font-medium cursor-pointer transition-colors ${
                  chatLang === lng
                    ? 'bg-[#234B36] text-white'
                    : 'text-[#565E55] hover:text-[#202820]'
                }`}
              >
                {lng === 'te' ? 'తెలుగు' : 'EN'}
              </button>
            ))}
          </div>

          {voice.synthesisSupported && (
            <button
              type="button"
              onClick={() => {
                setAutoReadReplies((prev) => {
                  const next = !prev;
                  if (!next && voice.isSpeaking) voice.stopSpeech();
                  return next;
                });
              }}
              aria-pressed={autoReadReplies}
              title={s.voice.autoReadToggle}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                autoReadReplies
                  ? 'bg-[#EFF4F0] border-[#234B36] text-[#234B36]'
                  : 'bg-[#FFFFFF] border-[#E8EAE3] text-[#565E55] hover:border-[#C7CEC0]'
              }`}
            >
              {autoReadReplies ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{s.voice.autoReadToggle}</span>
            </button>
          )}

          {messages.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[38px] px-3 py-1.5 bg-[#FFFFFF] border border-[#E8EAE3] hover:border-[#C7CEC0] rounded-lg text-xs font-medium text-[#565E55] hover:text-[#8A2C2C] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {s.clearChat}
            </button>
          )}
        </div>
      </div>

      {/* Inline Clear Confirmation */}
      {confirmClear && (
        <div
          role="alertdialog"
          className="bg-[#FDF2F2] border border-[#E8C5C5] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#8A2C2C]"
        >
          <span>{s.clearConfirm}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="min-h-[34px] px-3 py-1 bg-[#FFFFFF] border border-[#E8C5C5] rounded-lg text-[#202820] cursor-pointer"
            >
              {s.cancel}
            </button>
            <button
              type="button"
              onClick={() => void handleClearChat()}
              className="min-h-[34px] px-3 py-1 bg-[#8A2C2C] text-white rounded-lg font-medium cursor-pointer"
            >
              {s.confirmDelete}
            </button>
          </div>
        </div>
      )}

      {/* Schema Missing Notice */}
      {schemaMissing && (
        <div
          role="status"
          className="bg-[#FDF9F0] border border-[#E5CFA0] rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-[#7D5A1C]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#9A6F26]" />
          <p className="leading-relaxed">{s.schemaNotice}</p>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Sidebar: Chat History */}
        <aside
          className={`lg:col-span-3 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl flex flex-col overflow-hidden ${
            mobileHistoryOpen ? 'block' : 'hidden lg:flex'
          } lg:min-h-[580px] lg:max-h-[72vh]`}
        >
          <div className="p-3.5 border-b border-[#E8EAE3]">
            <button
              type="button"
              onClick={handleNewConversation}
              className="w-full min-h-[42px] px-3 py-2 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              {s.newConversation}
            </button>
          </div>

          <div className="px-3.5 pt-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#565E55]">
            {s.historyHeading}
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
            {loadingConversations ? (
              <div className="px-2 py-4 flex items-center gap-2 text-xs text-[#565E55]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {s.loadingHistory}
              </div>
            ) : conversations.length === 0 ? (
              <p className="px-2 py-4 text-xs text-[#565E55] leading-relaxed">
                {s.noConversations}
              </p>
            ) : (
              conversations.map((conv) => {
                const active = conv.id === activeConvId;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 transition-colors ${
                      active ? 'bg-[#EFF4F0] text-[#234B36]' : 'hover:bg-[#F8F8F4] text-[#202820]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void openConversation(conv.id)}
                      className="flex-1 min-w-0 text-left cursor-pointer space-y-0.5"
                    >
                      <p className="text-xs font-medium truncate">{conv.title}</p>
                      <p className="text-[11px] text-[#565E55] tabular-nums">
                        {formatShortDate(conv.updated_at)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteConversation(conv.id)}
                      aria-label={s.deleteConversation}
                      className="p-1.5 text-[#777F76] hover:text-[#8A2C2C] rounded cursor-pointer shrink-0 opacity-70 group-hover:opacity-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="lg:col-span-9 bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl flex flex-col min-h-[540px] max-h-[76vh] lg:min-h-[580px] lg:max-h-[72vh] overflow-hidden">
          {/* Safety Banner */}
          <div className="px-5 py-2.5 bg-[#F8F8F4] border-b border-[#E8EAE3] text-[11px] text-[#565E55] leading-relaxed">
            {s.safetyNote}
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
            {loadingMessages ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#565E55]">
                <Loader2 className="w-4 h-4 animate-spin" />
                {s.loadingMessages}
              </div>
            ) : messages.length === 0 ? (
              <div className="py-6 sm:py-10 max-w-xl mx-auto space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="font-display text-2xl font-semibold text-[#202820]">
                    {s.emptyTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#565E55] leading-relaxed">
                    {s.emptyBody}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#565E55] text-center">
                    {s.suggestedHeading}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {s.suggestedQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendMessage(q)}
                        className="text-left min-h-[48px] px-4 py-3 bg-[#F8F8F4] hover:bg-[#EFF4F0] border border-[#E8EAE3] hover:border-[#C7CEC0] rounded-xl text-xs sm:text-sm text-[#202820] transition-colors cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const toolText = !isUser ? formatTools(msg.tools_used) : null;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[76%] rounded-2xl px-4 py-3 space-y-2 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-[#234B36] text-white rounded-br-sm'
                          : 'bg-[#F8F8F4] border border-[#E8EAE3] text-[#202820] rounded-bl-sm'
                      }`}
                    >
                      {msg.signed_image_url && (
                        <img
                          src={msg.signed_image_url}
                          alt="Attached crop leaf"
                          className="max-h-48 w-auto rounded-lg border border-black/10 object-cover"
                        />
                      )}
                      <p>{msg.content}</p>
                    </div>
                    <div className="mt-1 px-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#565E55] tabular-nums">
                      <span>{isUser ? s.userLabel : s.assistantLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTime(msg.created_at)}</span>
                      {toolText && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#234B36]">
                            {s.toolsPrefix}: {toolText}
                          </span>
                        </>
                      )}

                      {!isUser && voice.synthesisSupported && (
                        <span className="inline-flex items-center gap-1.5 ml-1">
                          {voice.speakingMessageId === msg.id ? (
                            <>
                              <span className="inline-flex items-center gap-1 text-[#234B36] font-medium">
                                <span
                                  aria-hidden="true"
                                  className={`w-1.5 h-1.5 rounded-full bg-[#234B36] ${
                                    voice.isPaused ? '' : 'animate-pulse'
                                  }`}
                                />
                                {voice.isPaused ? s.voice.paused : s.voice.speaking}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  voice.isPaused ? voice.resumeSpeech() : voice.pauseSpeech()
                                }
                                aria-label={voice.isPaused ? s.voice.resume : s.voice.pause}
                                className="min-h-[34px] px-2.5 py-1 rounded-md border border-[#DCE2D7] bg-[#FFFFFF] text-[#234B36] hover:bg-[#EFF4F0] inline-flex items-center gap-1 cursor-pointer"
                              >
                                {voice.isPaused ? (
                                  <Play className="w-3 h-3" />
                                ) : (
                                  <Pause className="w-3 h-3" />
                                )}
                                <span>{voice.isPaused ? s.voice.resume : s.voice.pause}</span>
                              </button>
                              <button
                                type="button"
                                onClick={voice.stopSpeech}
                                aria-label={s.voice.stop}
                                className="min-h-[34px] px-2.5 py-1 rounded-md border border-[#E8EAE3] bg-[#FFFFFF] text-[#565E55] hover:text-[#8A2C2C] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Square className="w-2.5 h-2.5 fill-current" />
                                <span>{s.voice.stop}</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => voice.speak(msg.id, msg.content, msg.language || chatLang)}
                              aria-label={s.voice.listen}
                              className="min-h-[34px] px-2.5 py-1 rounded-md border border-[#E8EAE3] bg-[#FFFFFF] text-[#234B36] hover:bg-[#EFF4F0] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>{s.voice.listen}</span>
                            </button>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* Typing indicator */}
            {sending && (
              <div className="flex items-start">
                <div className="bg-[#F8F8F4] border border-[#E8EAE3] rounded-2xl rounded-bl-sm px-4 py-3 inline-flex items-center gap-2 text-xs text-[#565E55]">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#234B36] animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#234B36] animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#234B36] animate-bounce" />
                  </span>
                  <span>{s.typing}</span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Voice Notices & Errors */}
          {(error || attachError || voice.recognitionError || voice.synthesisError) && (
            <div
              role="alert"
              className="mx-4 sm:mx-6 mb-2 px-3.5 py-2 rounded-lg bg-[#FDF2F2] border border-[#E8C5C5] text-xs text-[#8A2C2C] flex items-center justify-between gap-2"
            >
              <span>
                {error ||
                  attachError ||
                  (voice.recognitionError ? s.voice.errors[voice.recognitionError] : '') ||
                  (voice.synthesisError ? s.voice.playbackError : '')}
              </span>
              {(voice.recognitionError || voice.synthesisError) && !error && !attachError && (
                <button
                  type="button"
                  onClick={() => {
                    voice.clearRecognitionError();
                    voice.clearSynthesisError();
                  }}
                  aria-label={s.cancel}
                  className="p-1 hover:opacity-75 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {voice.usedFallbackVoice && (
            <div
              role="status"
              className="mx-4 sm:mx-6 mb-2 px-3.5 py-2 rounded-lg bg-[#FDF9F0] border border-[#E5CFA0] text-[11px] text-[#7D5A1C] flex items-center justify-between gap-2"
            >
              <span>{s.voice.noTeluguVoiceNote}</span>
              <button
                type="button"
                onClick={voice.clearFallbackVoiceNote}
                aria-label={s.cancel}
                className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Live Listening / Recording & Transcribed Text Preview */}
          {voice.isListening && (
            <div
              role="status"
              aria-live="polite"
              className="mx-4 sm:mx-6 mb-2 p-3.5 bg-[#EFF4F0] border border-[#234B36]/40 rounded-xl space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#234B36]">
                  <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#8A2C2C] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#8A2C2C]" />
                  </span>
                  <span>
                    {s.voice.recordingBadge} · {s.voice.listeningLabel} ({voice.locale})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={voice.stopListening}
                    className="min-h-[32px] px-3 py-1 bg-[#234B36] text-white text-xs font-medium rounded-lg hover:bg-[#1B3B2A] cursor-pointer"
                  >
                    {s.voice.stopMic}
                  </button>
                  <button
                    type="button"
                    onClick={voice.cancelListening}
                    className="min-h-[32px] px-3 py-1 bg-[#FFFFFF] border border-[#DCE2D7] text-[#202820] text-xs font-medium rounded-lg hover:bg-[#F8F8F4] cursor-pointer"
                  >
                    {s.voice.cancelMic}
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-[#234B36]">
                  {s.voice.previewHeading}
                </p>
                <div className="bg-[#FFFFFF] border border-[#DCE2D7] rounded-lg px-3 py-2 text-xs sm:text-sm text-[#202820] min-h-[40px]">
                  {voice.interimTranscript || (
                    <span className="text-[#565E55]">{s.voice.previewEmpty}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {lastVoiceCaptured && !voice.isListening && draft.trim().length > 0 && (
            <div className="mx-4 sm:mx-6 mb-1.5 flex items-center justify-between gap-2 text-[11px] text-[#234B36]">
              <span>{s.voice.editHint}</span>
              <button
                type="button"
                onClick={() => {
                  setDraft('');
                  setLastVoiceCaptured(false);
                }}
                className="underline underline-offset-2 cursor-pointer shrink-0"
              >
                {s.voice.cancelMic}
              </button>
            </div>
          )}

          {/* Attached Image Preview */}
          {attachedImage && (
            <div className="mx-4 sm:mx-6 mb-2 flex items-center gap-3 p-2 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg">
              <img
                src={attachedImage.previewUrl}
                alt={attachedImage.name}
                className="w-12 h-12 rounded object-cover border border-[#E8EAE3]"
              />
              <span className="flex-1 min-w-0 text-xs text-[#202820] truncate">
                {attachedImage.name}
              </span>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label={s.removeImage}
                className="p-1.5 text-[#565E55] hover:text-[#8A2C2C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Composer */}
          <div className="border-t border-[#E8EAE3] bg-[#FFFFFF]">
            <form
              onSubmit={handleSubmit}
              className="p-3 sm:p-4 flex items-end gap-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={sending}
                aria-label={s.attachImage}
                title={s.attachImage}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E8EAE3] bg-[#F8F8F4] hover:bg-[#EFF4F0] text-[#234B36] flex items-center justify-center cursor-pointer disabled:opacity-50 shrink-0"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  voice.isListening ? voice.stopListening() : voice.startListening()
                }
                disabled={sending || !voice.recognitionSupported}
                aria-pressed={voice.isListening}
                aria-label={
                  !voice.recognitionSupported
                    ? s.voice.unsupportedInput
                    : voice.isListening
                    ? s.voice.stopMic
                    : `${s.voice.startMic} (${voice.locale})`
                }
                title={
                  !voice.recognitionSupported
                    ? s.voice.unsupportedInput
                    : voice.isListening
                    ? s.voice.stopMic
                    : `${s.voice.startMic} (${voice.locale})`
                }
                className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                  !voice.recognitionSupported
                    ? 'border-[#E8EAE3] bg-[#F8F8F4] text-[#9AA096] cursor-not-allowed'
                    : voice.isListening
                    ? 'border-[#8A2C2C] bg-[#FDF2F2] text-[#8A2C2C] ring-2 ring-[#8A2C2C]/25 cursor-pointer'
                    : 'border-[#E8EAE3] bg-[#F8F8F4] hover:bg-[#EFF4F0] text-[#234B36] cursor-pointer disabled:opacity-50'
                }`}
              >
                {!voice.recognitionSupported ? (
                  <MicOff className="w-5 h-5" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>

              <textarea
                ref={draftInputRef}
                rows={1}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (lastVoiceCaptured && !e.target.value.trim()) {
                    setLastVoiceCaptured(false);
                  }
                }}
                onKeyDown={handleKeyDown}
                maxLength={2000}
                placeholder={s.composerPlaceholder}
                className="flex-1 min-w-0 min-h-[44px] max-h-32 px-3.5 py-2.5 bg-[#F8F8F4] border border-[#E8EAE3] rounded-xl text-sm text-[#202820] resize-none focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
              />

              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label={s.send}
                className="min-h-[44px] px-4 bg-[#234B36] text-white text-sm font-medium rounded-xl hover:bg-[#1B3B2A] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">{s.send}</span>
              </button>
            </form>

            {!voice.recognitionSupported && (
              <p className="px-4 pb-2.5 text-[11px] text-[#565E55]">
                {s.voice.unsupportedInput}
              </p>
            )}
            {voice.recognitionSupported && !voice.synthesisSupported && (
              <p className="px-4 pb-2.5 text-[11px] text-[#565E55]">
                {s.voice.unsupportedOutput}
              </p>
            )}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
