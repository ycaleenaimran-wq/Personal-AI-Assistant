
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Brain, FileText, Globe, Menu, Plus, Settings as SettingsIcon, Sparkles, Trash2, Upload, X, Send, Mic, MicOff, Volume2, Download, SlidersHorizontal, Folder, Search } from "lucide-react";

import {
  api,
  type Conversation,
  type Message,
  type Memory,
  type DocumentItem,
  type WebSearchResult,
  type StreamEvent,
  type ChatFolder,
  type ChatSearchResult,
} from "@/lib/api";

import Sidebar from "@/components/Sidebar";
import ChatWindow from "@/components/ChatWindow";
import ChatInput from "@/components/ChatInput";
import ModelSelector from "@/components/ModelSelector";
import Settings from "@/components/Settings";

function readableError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message && error.message !== "[object Object]") {
    return error.message;
  }
  if (typeof error === "string" && error.trim()) return error;
  if (error && typeof error === "object") {
    const data = error as Record<string, unknown>;
    for (const key of ["message", "detail", "error"]) {
      const value = data[key];
      if (typeof value === "string" && value.trim()) return value;
    }
  }
  return fallback;
}

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [error, setError] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [memoryDraft, setMemoryDraft] = useState("");
  const [memoryCategory, setMemoryCategory] = useState("general");
  const [memoryBusy, setMemoryBusy] = useState(false);
  const [memoryError, setMemoryError] = useState("");
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [documentBusy, setDocumentBusy] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const [selectedDocumentId, setSelectedDocumentId] = useState<number | null>(null);
  const [documentQuestion, setDocumentQuestion] = useState("");
  const [documentAnswer, setDocumentAnswer] = useState("");
  const [webSearchOpen, setWebSearchOpen] = useState(false);
  const [webQuery, setWebQuery] = useState("");
  const [webAnswer, setWebAnswer] = useState("");
  const [webResults, setWebResults] = useState<WebSearchResult[]>([]);
  const [webBusy, setWebBusy] = useState(false);
  const [webError, setWebError] = useState("");
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [customInstructions, setCustomInstructions] = useState("");
  const [instructionsBusy, setInstructionsBusy] = useState(false);
  const [instructionsError, setInstructionsError] = useState("");
  const [foldersOpen, setFoldersOpen] = useState(false);
  const [folders, setFolders] = useState<ChatFolder[]>([]);
  const [folderDraft, setFolderDraft] = useState("");
  const [folderBusy, setFolderBusy] = useState(false);
  const [folderError, setFolderError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [chatQuery, setChatQuery] = useState("");
  const [chatResults, setChatResults] = useState<ChatSearchResult[]>([]);
  const [chatSearchBusy, setChatSearchBusy] = useState(false);
  const [chatSearchError, setChatSearchError] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef<any>(null);

  const abortRef = useRef<AbortController | null>(null);
  const activeIdRef = useRef("");
  const pendingTokenRef = useRef("");
  const tokenFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const loadConversations = useCallback(async () => {
    const chats = await api.getConversations();
    setConversations(chats);
    return chats;
  }, []);

  const refreshHistory = useCallback(async (id: string) => {
    const history = await api.getHistory(id);

    if (activeIdRef.current === id) {
      setMessages(history);
    }
  }, []);

  useEffect(() => {
    async function initialize() {
      try {
        if (!localStorage.getItem("myai_token")) {
          setAuthenticated(false);
          return;
        }
        await api.me();
        setAuthenticated(true);
        const chats = await loadConversations();
        try { setFolders(await api.getFolders()); } catch { /* folder controls can retry when opened */ }
        const previousId = localStorage.getItem("myai_active");
        const selected = chats.find(c => c.id === previousId) || chats[0];

        if (selected) setActiveId(selected.id);

        const models = await api.getModels();

        setSelectedModel(
          models.models.includes(models.current_model)
            ? models.current_model
            : models.models[0] || models.current_model
        );
      } catch (err) {
        localStorage.removeItem("myai_token");
        setAuthenticated(false);
        setError(readableError(err, "Backend unavailable"));
      } finally {
        setReady(true);
      }
    }

    const savedTheme = localStorage.getItem("myai_theme");

    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
    }

    initialize();
  }, [loadConversations]);

  useEffect(() => {
    if (activeId) {
      localStorage.setItem("myai_active", activeId);
    }
  }, [activeId]);

  useEffect(() => {
    localStorage.setItem("myai_theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }

    let cancelled = false;

    async function loadHistory() {
      try {
        const history = await api.getHistory(activeId);

        if (!cancelled) {
          setMessages(history);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load chat history.");
        }
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [activeId]);

  async function newChat() {
    if (loading) return;

    try {
      const chat = await api.createConversation();

      setConversations(old => [chat, ...old]);
      setActiveId(chat.id);
      setMessages([]);
      setMessage("");
      setError("");
      setMobileMenu(false);
    } catch (err) {
      setError(
        readableError(err, "Creation failed")
      );
    }
  }

  async function renameChat(id: string, title: string) {
    try {
      await api.renameConversation(id, title);
      await loadConversations();
    } catch (err) {
      setError(readableError(err, "Rename failed"));
    }
  }

  async function deleteChat(id: string) {
    if (loading && activeId === id) return;

    if (!window.confirm("Delete this conversation permanently?")) {
      return;
    }

    try {
      await api.deleteConversation(id);
      const remaining = await loadConversations();

      if (activeId === id) {
        setActiveId(remaining[0]?.id || "");
        setMessages([]);
      }
    } catch (err) {
      setError(readableError(err, "Delete failed"));
    }
  }

  const flushPendingTokens = useCallback(() => {
    if (tokenFlushTimerRef.current) {
      clearTimeout(tokenFlushTimerRef.current);
      tokenFlushTimerRef.current = null;
    }
    const content = pendingTokenRef.current;
    if (!content) return;
    pendingTokenRef.current = "";
    setMessages(old => {
      const updated = [...old];
      const last = updated[updated.length - 1];
      if (last?.role === "assistant") {
        updated[updated.length - 1] = { ...last, content: last.content + content };
      }
      return updated;
    });
  }, []);

  function appendToken(content: string) {
    pendingTokenRef.current += content;
    // Batch rapid Ollama token events into at most one UI update per 35 ms.
    if (!tokenFlushTimerRef.current) {
      tokenFlushTimerRef.current = setTimeout(flushPendingTokens, 35);
    }
  }

  useEffect(() => () => {
    if (tokenFlushTimerRef.current) clearTimeout(tokenFlushTimerRef.current);
  }, []);

  function handleStreamEvent(event: StreamEvent) {
    if (event.type === "token") appendToken(event.content);
    if (event.type === "done" || event.type === "error") flushPendingTokens();
    if (event.type === "error") throw new Error(event.message);
  }

  function stopGeneration() {
    abortRef.current?.abort();
  }

  async function sendMessage() {
    if (
      !message.trim() ||
      loading ||
      !activeId ||
      !selectedModel
    ) {
      return;
    }

    const text = message.trim();
    const currentId = activeId;
    const controller = new AbortController();

    abortRef.current = controller;

    setMessage("");
    setMessages(old => [
      ...old,
      { role: "user", content: text },
      { role: "assistant", content: "" },
    ]);

    setLoading(true);
    setError("");

    try {
      await api.streamMessage(
        currentId,
        text,
        selectedModel,
        handleStreamEvent,
        controller.signal
      );

      await loadConversations();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("Generation stopped.");
      } else {
        setError(
          readableError(err, "AI request failed")
        );
      }

      try {
        await refreshHistory(currentId);
      } catch {
        // Keep the existing visible messages if history refresh fails.
      }
    } finally {
      flushPendingTokens();
      if (abortRef.current === controller) {
        abortRef.current = null;
      }

      setLoading(false);
    }
  }

  async function regenerateResponse() {
    if (loading || !activeId || !selectedModel) return;

    const currentId = activeId;
    const controller = new AbortController();

    abortRef.current = controller;

    setLoading(true);
    setError("");

    setMessages(old => {
      const updated = [...old];
      const last = updated[updated.length - 1];

      if (last?.role === "assistant") {
        updated[updated.length - 1] = {
          ...last,
          content: "",
        };
      }

      return updated;
    });

    try {
      await api.regenerateMessage(
        currentId,
        selectedModel,
        handleStreamEvent,
        controller.signal
      );

      await loadConversations();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("Regeneration stopped.");
      } else {
        setError(
          readableError(err, "Could not regenerate response")
        );
      }

      try {
        await refreshHistory(currentId);
      } catch {
        // Keep visible content if refresh fails.
      }
    } finally {
      flushPendingTokens();
      if (abortRef.current === controller) {
        abortRef.current = null;
      }

      setLoading(false);
    }
  }

  async function editMessage(index: number, editedText: string) {
    if (loading || !activeId || !selectedModel) return;

    const currentId = activeId;
    const controller = new AbortController();

    abortRef.current = controller;

    setLoading(true);
    setError("");

    try {
      await api.editMessage(
        currentId,
        index,
        editedText,
        selectedModel
      );

      setMessages(old => [
        ...old.slice(0, index),
        { role: "user", content: editedText },
        { role: "assistant", content: "" },
      ]);

      await api.streamMessage(
        currentId,
        editedText,
        selectedModel,
        handleStreamEvent,
        controller.signal
      );

      await loadConversations();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("Generation stopped.");
      } else {
        setError(
          readableError(err, "Edit request failed")
        );
      }

      try {
        await refreshHistory(currentId);
      } catch {
        // Keep visible messages if refresh fails.
      }
    } finally {
      flushPendingTokens();
      if (abortRef.current === controller) {
        abortRef.current = null;
      }

      setLoading(false);
    }
  }

  async function openMemoryManager() {
    setMemoryOpen(true);
    setMemoryError("");
    setMemoryBusy(true);
    try {
      setMemories(await api.getMemories());
    } catch (err) {
      setMemoryError(readableError(err, "Could not load memories."));
    } finally {
      setMemoryBusy(false);
    }
  }

  async function saveMemory() {
    const content = memoryDraft.trim();
    if (!content || memoryBusy) return;

    setMemoryBusy(true);
    setMemoryError("");
    try {
      await api.createMemory(content, memoryCategory);
      setMemoryDraft("");
      setMemories(await api.getMemories());
    } catch (err) {
      setMemoryError(readableError(err, "Could not save memory."));
    } finally {
      setMemoryBusy(false);
    }
  }

  async function removeMemory(id: number) {
    if (memoryBusy) return;
    setMemoryBusy(true);
    setMemoryError("");
    try {
      await api.deleteMemory(id);
      setMemories(old => old.filter(item => item.id !== id));
    } catch (err) {
      setMemoryError(readableError(err, "Could not delete memory."));
    } finally {
      setMemoryBusy(false);
    }
  }

  async function openDocuments() {
    setDocumentsOpen(true);
    setDocumentError("");
    setDocumentBusy(true);
    try {
      const items = await api.getDocuments();
      setDocuments(items);
      if (selectedDocumentId === null && items.length) setSelectedDocumentId(items[0].id);
    } catch (err) {
      setDocumentError(readableError(err, "Could not load documents."));
    } finally {
      setDocumentBusy(false);
    }
  }

  async function uploadDocument(file?: File) {
    if (!file || documentBusy) return;
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension || !["pdf", "docx", "txt"].includes(extension)) {
      setDocumentError("Only PDF, DOCX and TXT files are supported.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setDocumentError("File is too large. Maximum size is 15 MB.");
      return;
    }
    setDocumentBusy(true);
    setDocumentError("");
    try {
      const result = await api.uploadDocument(file);
      const items = await api.getDocuments();
      setDocuments(items);
      setSelectedDocumentId(result.id);
      setDocumentAnswer("");
      setDocumentQuestion("");
    } catch (err) {
      setDocumentError(readableError(err, "Upload failed."));
    } finally {
      setDocumentBusy(false);
    }
  }

  async function removeDocument(id: number) {
    if (documentBusy || !window.confirm("Delete this document permanently?")) return;
    setDocumentBusy(true);
    setDocumentError("");
    try {
      await api.deleteDocument(id);
      const remaining = documents.filter(item => item.id !== id);
      setDocuments(remaining);
      if (selectedDocumentId === id) {
        setSelectedDocumentId(remaining[0]?.id ?? null);
        setDocumentAnswer("");
      }
    } catch (err) {
      setDocumentError(readableError(err, "Could not delete document."));
    } finally {
      setDocumentBusy(false);
    }
  }

  async function askDocument() {
    const question = documentQuestion.trim();
    if (!question || selectedDocumentId === null || documentBusy || !selectedModel) return;
    setDocumentBusy(true);
    setDocumentError("");
    setDocumentAnswer("");
    try {
      const result = await api.askDocument(selectedDocumentId, question, selectedModel);
      setDocumentAnswer(result.answer);
    } catch (err) {
      setDocumentError(readableError(err, "Could not ask the document."));
    } finally {
      setDocumentBusy(false);
    }
  }

  async function runWebSearch() {
    if (!webQuery.trim() || !selectedModel || webBusy) return;
    setWebBusy(true);
    setWebError("");
    setWebAnswer("");
    setWebResults([]);
    try {
      const response = await api.webSearch(webQuery.trim(), selectedModel);
      setWebAnswer(response.answer);
      setWebResults(response.results);
    } catch (err) {
      setWebError(readableError(err, "Web search failed"));
    } finally {
      setWebBusy(false);
    }
  }

  async function openCustomInstructions() {
    setInstructionsOpen(true);
    setInstructionsError("");
    try {
      const result = await api.getCustomInstructions();
      setCustomInstructions(result.instructions);
    } catch (err) {
      setInstructionsError(readableError(err, "Could not load instructions"));
    }
  }

  async function saveCustomInstructions() {
    setInstructionsBusy(true);
    setInstructionsError("");
    try {
      await api.saveCustomInstructions(customInstructions);
      setInstructionsOpen(false);
    } catch (err) {
      setInstructionsError(readableError(err, "Could not save instructions"));
    } finally {
      setInstructionsBusy(false);
    }
  }

  function exportChat(format: "txt" | "md") {
    if (!messages.length) return;
    const title = activeChat?.title || "MyAI Chat";
    const body = messages.map(item => `${item.role === "user" ? "You" : "MyAI"}:\n${item.content}`).join("\n\n---\n\n");
    const content = format === "md" ? `# ${title}\n\n${body}` : `${title}\n\n${body}`;
    const blob = new Blob([content], { type: format === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${title.replace(/[^a-z0-9-_ ]/gi, "_").trim() || "myai-chat"}.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function toggleVoiceInput() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setError("Voice input is not supported in this browser. Try a recent Chrome or Edge version.");
      return;
    }
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      setMessage(transcript);
    };
    recognition.onerror = () => { setListening(false); setError("Voice input could not start. Check microphone permission."); };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  function speakLatestReply() {
    const latest = [...messages].reverse().find(item => item.role === "assistant" && item.content.trim());
    if (!latest || !("speechSynthesis" in window)) {
      setError("No assistant reply to read, or speech output is unavailable.");
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(latest.content);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  }

  async function openFolders() {
    setFoldersOpen(true);
    setFolderError("");
    try { setFolders(await api.getFolders()); }
    catch (err) { setFolderError(readableError(err, "Could not load folders")); }
  }

  async function addFolder() {
    const name = folderDraft.trim();
    if (!name) return;
    setFolderBusy(true); setFolderError("");
    try {
      await api.createFolder(name);
      setFolderDraft("");
      setFolders(await api.getFolders());
    } catch (err) { setFolderError(readableError(err, "Could not create folder")); }
    finally { setFolderBusy(false); }
  }

  async function moveActiveChat(folderValue: string) {
    if (!activeId) return;
    const folderId = folderValue === "" ? null : Number(folderValue);
    setFolderBusy(true); setFolderError("");
    try {
      await api.moveConversation(activeId, folderId);
      await loadConversations();
    } catch (err) { setFolderError(readableError(err, "Could not move conversation")); }
    finally { setFolderBusy(false); }
  }

  async function removeFolder(id: number) {
    if (!window.confirm("Delete this folder? Conversations will be kept outside folders.")) return;
    setFolderBusy(true); setFolderError("");
    try { await api.deleteFolder(id); setFolders(await api.getFolders()); await loadConversations(); }
    catch (err) { setFolderError(readableError(err, "Could not delete folder")); }
    finally { setFolderBusy(false); }
  }

  async function runChatSearch() {
    if (!chatQuery.trim()) { setChatSearchError("Enter a word or phrase to search."); return; }
    setChatSearchBusy(true); setChatSearchError("");
    try { const result = await api.searchChats(chatQuery.trim()); setChatResults(result.results); }
    catch (err) { setChatSearchError(readableError(err, "Search failed")); }
    finally { setChatSearchBusy(false); }
  }

  async function submitAuth() {
    setAuthBusy(true);
    setAuthError("");
    try {
      const result = authMode === "signup"
        ? await api.signup(authUsername.trim(), authPassword)
        : await api.login(authUsername.trim(), authPassword);
      localStorage.setItem("myai_token", result.token);
      setAuthenticated(true);
      setAuthPassword("");
      const chats = await api.getConversations();
      setConversations(chats);
      const previousId = localStorage.getItem("myai_active");
      const selected = chats.find(c => c.id === previousId) || chats[0];
      if (selected) setActiveId(selected.id);
      setFolders(await api.getFolders());
      const models = await api.getModels();
      setSelectedModel(models.models.includes(models.current_model) ? models.current_model : models.models[0] || models.current_model);
      setError("");
    } catch (err) {
      setAuthError(readableError(err, "Authentication failed"));
      setAuthenticated(false);
      localStorage.removeItem("myai_token");
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    try { await api.logout(); } catch { /* local token is cleared regardless */ }
    localStorage.removeItem("myai_token");
    setAuthenticated(false);
    setConversations([]); setMessages([]); setActiveId("");
    setAuthPassword(""); setAuthError("");
  }

  const activeChat = useMemo(
    () => conversations.find(conversation => conversation.id === activeId),
    [conversations, activeId]
  );
  const isDark = theme === "dark";

  if (!ready) {
    return (
      <main className="neural-bg grid min-h-screen place-items-center text-white">
        <div className="flex flex-col items-center gap-5">
          <div className="ai-orb size-16">
            <div className="orb-core" />
          </div>

          <p className="text-[10px] tracking-[.3em] text-violet-300">
            INITIALIZING NEURAL SYSTEM
          </p>
        </div>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="neural-bg grid min-h-screen place-items-center px-4 text-white">
        <section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111321]/95 p-7 shadow-2xl">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-violet-600/20 text-2xl">✦</div>
            <h1 className="text-2xl font-semibold">MyAI</h1>
            <p className="mt-2 text-sm text-slate-400">{authMode === "signup" ? "Create your local account" : "Log in to your local assistant"}</p>
          </div>
          <form onSubmit={e => { e.preventDefault(); void submitAuth(); }} className="space-y-4">
            <label className="block text-xs text-slate-300">Username
              <input value={authUsername} onChange={e => setAuthUsername(e.target.value)} minLength={3} maxLength={40} autoComplete="username" required className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm outline-none focus:border-violet-400/60" placeholder="Your username" />
            </label>
            <label className="block text-xs text-slate-300">Password
              <input value={authPassword} onChange={e => setAuthPassword(e.target.value)} minLength={10} maxLength={128} type="password" autoComplete={authMode === "signup" ? "new-password" : "current-password"} required className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-sm outline-none focus:border-violet-400/60" placeholder="At least 10 characters" />
            </label>
            {authError && <p role="alert" aria-live="assertive" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{authError}</p>}
            <button disabled={authBusy || !authUsername.trim() || authPassword.length < 10} className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold transition hover:bg-violet-500 disabled:opacity-40">{authBusy ? "Please wait..." : authMode === "signup" ? "Create account" : "Log in"}</button>
          </form>
          <button onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setAuthError(""); }} className="mt-5 w-full text-center text-xs text-violet-300 hover:text-violet-200">{authMode === "login" ? "First time? Create the local account" : "Already have an account? Log in"}</button>
          <p className="mt-5 text-center text-[10px] leading-5 text-slate-500">Local single-user account. Choose a password you can keep safe; password recovery is not configured yet.</p>
        </section>
      </main>
    );
  }

  return (
    <main
      className={`relative isolate flex h-[100dvh] min-h-0 w-full overflow-hidden selection:bg-violet-500/30 ${
        isDark ? "neural-bg text-white" : "bg-gradient-to-br from-slate-50 via-white to-violet-50/70 text-slate-900"
      }`}
    >
      {isDark && (
        <div className="neural-grid pointer-events-none absolute inset-0" />
      )}
      <div className="relative z-20 hidden h-full lg:flex">
        <Sidebar
          conversations={conversations}
          activeId={activeId}
          loading={loading}
          onNew={newChat}
          onSelect={setActiveId}
          onRename={renameChat}
          onDelete={deleteChat}
        />
      </div>

      {mobileMenu && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            aria-label="Close menu"
            onClick={() => setMobileMenu(false)}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <div className="relative z-10 h-full w-[min(88vw,320px)] max-w-[320px] shadow-2xl">
            <Sidebar
              conversations={conversations}
              activeId={activeId}
              loading={loading}
              onNew={newChat}
              onSelect={id => {
                setActiveId(id);
                setMobileMenu(false);
              }}
              onRename={renameChat}
              onDelete={deleteChat}
            />

            <button
              onClick={() => setMobileMenu(false)}
              className="absolute right-2 top-3 rounded-lg bg-white/10 p-2 text-white"
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
            <button
              onClick={() => { setMobileMenu(false); void signOut(); }}
              className="absolute bottom-4 left-4 right-4 rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-3 text-left text-xs font-medium text-red-300"
            >
              Log out of MyAI
            </button>
          </div>
        </div>
      )}

      <section className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header
          className={`relative flex min-h-[64px] shrink-0 flex-col items-stretch justify-center gap-2 border-b px-3 py-2 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-4 md:min-h-[72px] md:px-6 ${
            isDark
              ? "border-white/[.07] bg-[#0b0c18]/75 shadow-black/10"
              : "border-slate-200/80 bg-white/90"
          } backdrop-blur-xl`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileMenu(true)}
              className="rounded-lg border border-white/10 p-2 md:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={19} />
            </button>

            <div className="grid size-10 shrink-0 place-items-center rounded-2xl border border-violet-400/25 bg-gradient-to-br from-violet-500/20 to-indigo-500/10 shadow-lg shadow-violet-950/10">
              <Sparkles size={19} className="text-violet-300" />
            </div>

            <div className="min-w-0">
              <p className="font-semibold tracking-tight">MyAI</p>
              <p className="max-w-40 truncate text-[10px] text-slate-500">
                {activeChat?.title || "Neural Intelligence"}
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            <label htmlFor="active-chat-folder" className="text-[10px] text-slate-500">Folder</label>
            <select id="active-chat-folder" value={activeChat?.folder_id ?? ""} onChange={event => void moveActiveChat(event.target.value)} disabled={!activeId || folderBusy} className="max-w-36 rounded-lg border border-white/10 bg-[#17182a] px-2 py-1.5 text-[11px] text-slate-300 outline-none">
              <option value="">Unfiled</option>
              {folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
            </select>
          </div>

          <div className="flex min-w-0 max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 sm:gap-2 sm:overflow-visible">
            <ModelSelector
              selected={selectedModel}
              onChange={setSelectedModel}
            />
            <button onClick={() => exportChat("md")} title="Export chat as Markdown" aria-label="Export chat" className="shrink-0 rounded-xl border border-white/10 bg-white/[.025] p-2 sm:p-2.5 text-slate-400 transition hover:text-white" disabled={!messages.length}><Download size={17} /></button>
            <button onClick={() => { setSearchOpen(true); setChatSearchError(""); }} title="Search across chats" aria-label="Search chats" className="shrink-0 rounded-xl border border-white/10 bg-white/[.025] p-2 sm:p-2.5 text-slate-400 transition hover:text-white"><Search size={17} /></button>
            <button onClick={openFolders} title="Manage chat folders" aria-label="Manage chat folders" className="shrink-0 rounded-xl border border-white/10 bg-white/[.025] p-2 sm:p-2.5 text-slate-400 transition hover:text-white"><Folder size={17} /></button>
            <button onClick={openCustomInstructions} title="Custom instructions" aria-label="Custom instructions" className="shrink-0 rounded-xl border border-white/10 bg-white/[.025] p-2 sm:p-2.5 text-slate-400 transition hover:text-white"><SlidersHorizontal size={17} /></button>

            <button
              onClick={() => { setWebSearchOpen(true); setWebError(""); }}
              aria-label="Open web search"
              title="Web Search"
              className="shrink-0 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-2 sm:p-2.5 text-emerald-300 transition hover:border-emerald-400/40 hover:text-white"
            >
              <Globe size={17} />
            </button>
            <button
              onClick={openDocuments}
              aria-label="Open documents"
              title="Documents"
              className="shrink-0 rounded-xl border border-cyan-400/20 bg-cyan-500/10 p-2 sm:p-2.5 text-cyan-300 transition hover:border-cyan-400/40 hover:text-white"
            >
              <FileText size={17} />
            </button>
            <button
              onClick={openMemoryManager}
              aria-label="Open memory manager"
              title="Memory"
              className="shrink-0 rounded-xl border border-violet-400/20 bg-violet-500/10 p-2 sm:p-2.5 text-violet-300 transition hover:border-violet-400/40 hover:text-white"
            >
              <Brain size={17} />
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="rounded-xl border border-white/10 bg-white/[.025] p-2.5 text-slate-400 transition hover:border-violet-400/30 hover:text-white"
            >
              <SettingsIcon size={17} />
            </button>
            <button
              onClick={() => void signOut()}
              title="Log out of MyAI"
              aria-label="Log out"
              className="ml-1 shrink-0 rounded-xl border border-red-400/25 bg-red-500/10 px-2.5 py-2 sm:px-3 sm:py-2.5 text-[11px] sm:text-xs font-medium text-red-300 transition hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-200"
            >
              Log out
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="mx-3 mt-2 flex min-w-0 items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300 sm:mx-4 md:mx-8"
          >
            <span className="min-w-0 break-words">{error}</span>
            <button
              onClick={() => setError("")}
              className="shrink-0 rounded-md px-2 py-1 underline underline-offset-2 hover:text-red-100 focus:outline-none focus:ring-2 focus:ring-red-300/50"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="mx-3 mt-2 flex items-center gap-2 text-[11px] text-violet-300 sm:mx-4 md:mx-8"
          >
            <span className="size-2 animate-pulse rounded-full bg-violet-400" />
            MyAI is generating a response…
          </div>
        )}

        <div aria-busy={loading} className="neural-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-4 sm:px-4 sm:py-5 md:px-7 md:py-7 xl:px-14">
          <ChatWindow
            messages={messages}
            loading={loading}
            onEdit={editMessage}
            onRegenerate={regenerateResponse}
          />
        </div>

        <div
          className={`shrink-0 border-t px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_40px_rgba(0,0,0,0.04)] sm:px-4 sm:pt-4 md:px-7 xl:px-14 ${
            isDark
              ? "border-white/[.06] bg-[#090a15]/80"
              : "border-slate-200/80 bg-white/90"
          } backdrop-blur-xl`}
        >
          <div className="mx-auto w-full min-w-0 max-w-3xl">
            <div className="mb-2 flex justify-end gap-2">
              <button onClick={toggleVoiceInput} title={listening ? "Stop voice input" : "Voice input"} aria-label="Voice input" className={`rounded-lg border p-2 ${listening ? "border-red-400/40 bg-red-500/10 text-red-300" : "border-white/10 text-slate-400 hover:text-white"}`}><Mic size={16} /></button>
              <button onClick={speakLatestReply} title={speaking ? "Stop reading" : "Read latest reply aloud"} aria-label="Read latest reply" className="rounded-lg border border-white/10 p-2 text-slate-400 hover:text-white"><Volume2 size={16} /></button>
            </div>
            <ChatInput
              value={message}
              loading={loading}
              disabled={!activeId || !selectedModel}
              onChange={setMessage}
              onSend={sendMessage}
              onStop={stopGeneration}
            />

            <p className="mt-2 text-center text-[8px] font-medium tracking-[.12em] text-slate-500/90 sm:mt-3 sm:text-[9px] sm:tracking-[.18em]">
              MYAI · YOUR PERSONAL NEURAL INTELLIGENCE
            </p>
          </div>
        </div>
      </section>

      {instructionsOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <section className="w-full max-w-xl rounded-2xl border border-violet-400/20 bg-[#101120] p-5 text-white shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold">Custom Instructions</h2><p className="mt-1 text-xs text-slate-400">Set preferences MyAI should follow across chats.</p></div><button onClick={() => setInstructionsOpen(false)} aria-label="Close custom instructions" className="rounded-lg p-2 text-slate-400 hover:bg-white/10"><X size={18} /></button></div>
            <textarea value={customInstructions} onChange={event => setCustomInstructions(event.target.value)} maxLength={6000} rows={8} placeholder="Example: Keep answers concise, explain technical steps one by one, and use Roman Urdu when I write in Roman Urdu." className="w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none focus:border-violet-400/50" />
            <p className="mt-2 text-right text-[10px] text-slate-500">{customInstructions.length}/6000</p>
            {instructionsError && <p className="mt-2 rounded-lg bg-red-500/10 p-2 text-xs text-red-300">{instructionsError}</p>}
            <div className="mt-4 flex justify-end gap-2"><button onClick={() => setInstructionsOpen(false)} className="rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-300">Cancel</button><button onClick={saveCustomInstructions} disabled={instructionsBusy} className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{instructionsBusy ? "Saving..." : "Save instructions"}</button></div>
          </section>
        </div>
      )}

      {documentsOpen && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <section className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#101120] text-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl border border-cyan-400/20 bg-cyan-500/10">
                  <FileText size={20} className="text-cyan-300" />
                </div>
                <div>
                  <h2 className="font-semibold">MyAI Documents</h2>
                  <p className="text-xs text-slate-400">Upload files and ask questions about their content</p>
                </div>
              </div>
              <button onClick={() => setDocumentsOpen(false)} aria-label="Close documents" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
                <X size={18} />
              </button>
            </header>

            <div className="neural-scroll space-y-5 overflow-y-auto p-5">
              <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-cyan-400/30 bg-cyan-500/[.05] px-4 py-7 text-center transition hover:bg-cyan-500/10">
                <Upload size={24} className="text-cyan-300" />
                <span className="text-sm font-semibold">Choose a document to upload</span>
                <span className="text-[11px] text-slate-400">PDF, DOCX or TXT · Maximum 15 MB</span>
                <input type="file" accept=".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" disabled={documentBusy} onChange={event => { const file = event.target.files?.[0]; void uploadDocument(file); event.currentTarget.value = ""; }} />
              </label>

              {documentError && <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{documentError}</p>}
              {documentBusy && <p className="text-center text-xs text-cyan-300">Working on your document...</p>}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Uploaded documents</h3>
                  <span className="text-xs text-slate-500">{documents.length} files</span>
                </div>
                {documents.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/10 px-4 py-7 text-center text-xs text-slate-500">No documents uploaded yet.</p>
                ) : documents.map(item => (
                  <article key={item.id} className={`flex items-center gap-3 rounded-xl border p-3 ${selectedDocumentId === item.id ? "border-cyan-400/40 bg-cyan-500/[.08]" : "border-white/[.07] bg-white/[.025]"}`}>
                    <button onClick={() => { setSelectedDocumentId(item.id); setDocumentAnswer(""); }} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <FileText size={18} className="shrink-0 text-cyan-300" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-slate-200">{item.filename}</span>
                        <span className="text-[10px] uppercase text-slate-500">{item.file_type} · {item.characters.toLocaleString()} characters</span>
                      </span>
                    </button>
                    <button onClick={() => removeDocument(item.id)} disabled={documentBusy} title="Delete document" aria-label={`Delete ${item.filename}`} className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-40">
                      <Trash2 size={15} />
                    </button>
                  </article>
                ))}
              </div>

              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[.03] p-4">
                <h3 className="text-sm font-semibold">Ask this document</h3>
                <p className="text-xs text-slate-400">Select a file above, then ask a question. Answers are based on the document text.</p>
                <textarea value={documentQuestion} onChange={event => setDocumentQuestion(event.target.value)} rows={3} placeholder="Example: Summarize the main points of this document..." className="w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50" />
                <button onClick={askDocument} disabled={!documentQuestion.trim() || selectedDocumentId === null || documentBusy || !selectedModel} className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40">
                  <Send size={14} /> Ask MyAI
                </button>
                {documentAnswer && <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/[.05] p-4"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-cyan-300">MyAI answer</p><p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">{documentAnswer}</p></div>}
              </div>
            </div>
          </section>
        </div>
      )}

      {webSearchOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <section className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#101120] text-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-500/10">
                  <Globe size={20} className="text-emerald-300" />
                </div>
                <div>
                  <h2 className="font-semibold">MyAI Web Search</h2>
                  <p className="text-xs text-slate-400">Search the web and get an AI summary with source links</p>
                </div>
              </div>
              <button onClick={() => setWebSearchOpen(false)} aria-label="Close web search" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
                <X size={18} />
              </button>
            </header>
            <div className="neural-scroll space-y-4 overflow-y-auto p-5">
              <form onSubmit={event => { event.preventDefault(); void runWebSearch(); }} className="flex flex-col gap-2 sm:flex-row">
                <input value={webQuery} onChange={event => setWebQuery(event.target.value)} maxLength={300} placeholder="Search anything on the web..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-400/50" />
                <button type="submit" disabled={!webQuery.trim() || webBusy || !selectedModel} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-40">
                  <Globe size={16} /> {webBusy ? "Searching..." : "Search"}
                </button>
              </form>
              {webError && <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{webError}</p>}
              {webBusy && <p className="text-center text-xs text-emerald-300">Searching the web and preparing your answer...</p>}
              {webAnswer && <article className="rounded-xl border border-emerald-400/20 bg-emerald-500/[.05] p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-300">AI summary</p>
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">{webAnswer}</p>
              </article>}
              {webResults.length > 0 && <div className="space-y-3">
                <h3 className="text-sm font-semibold">Sources ({webResults.length})</h3>
                {webResults.map((item, index) => <article key={`${item.url}-${index}`} className="rounded-xl border border-white/[.07] bg-white/[.025] p-3">
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-emerald-300 hover:underline">[{index + 1}] {item.title}</a>
                  {item.snippet && <p className="mt-2 text-xs leading-5 text-slate-400">{item.snippet}</p>}
                  <p className="mt-2 break-all text-[10px] text-slate-500">{item.url}</p>
                </article>)}
              </div>}
              {!webAnswer && !webBusy && !webError && <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-slate-500">Enter a search query to get started.</p>}
              <p className="text-[10px] leading-5 text-slate-500">Search results are summaries from indexed pages. Open the source links to verify important or current information.</p>
            </div>
          </section>
        </div>
      )}

      {memoryOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <section className="max-h-[85dvh] w-full max-w-xl overflow-hidden rounded-2xl border border-violet-400/20 bg-[#101120] text-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl border border-violet-400/20 bg-violet-500/10">
                  <Brain size={20} className="text-violet-300" />
                </div>
                <div>
                  <h2 className="font-semibold">MyAI Memory</h2>
                  <p className="text-xs text-slate-400">Memories you explicitly save</p>
                </div>
              </div>
              <button
                onClick={() => setMemoryOpen(false)}
                aria-label="Close memory manager"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </header>

            <div className="neural-scroll max-h-[calc(85dvh-76px)] space-y-5 overflow-y-auto p-5">
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[.03] p-4">
                <label className="block text-xs font-medium text-slate-300" htmlFor="memory-content">
                  Add a memory
                </label>
                <textarea
                  id="memory-content"
                  value={memoryDraft}
                  onChange={event => setMemoryDraft(event.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="Example: MyAI is my personal assistant project..."
                  className="w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-violet-400/50"
                />
                <div className="flex flex-wrap gap-2">
                  <select
                    value={memoryCategory}
                    onChange={event => setMemoryCategory(event.target.value)}
                    className="rounded-lg border border-white/10 bg-[#17182a] px-3 py-2 text-xs text-slate-200 outline-none"
                  >
                    <option value="general">General</option>
                    <option value="project">Project</option>
                    <option value="preference">Preference</option>
                    <option value="work">Work / Study</option>
                  </select>
                  <button
                    onClick={saveMemory}
                    disabled={!memoryDraft.trim() || memoryBusy}
                    className="ml-auto inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus size={14} />
                    Save memory
                  </button>
                </div>
                <p className="text-[11px] leading-5 text-slate-500">
                  Memories are saved only when you add them here. They are separate from chat history.
                </p>
              </div>

              {memoryError && (
                <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
                  {memoryError}
                </p>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Saved memories</h3>
                  <span className="text-xs text-slate-500">{memories.length} saved</span>
                </div>

                {memoryBusy && memories.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">Loading memories...</p>
                ) : memories.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-slate-500">
                    No memories saved yet. Add one above to get started.
                  </p>
                ) : (
                  memories.map(item => (
                    <article
                      key={item.id}
                      className="flex items-start gap-3 rounded-xl border border-white/[.07] bg-white/[.025] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="mb-2 inline-block rounded-full bg-violet-500/10 px-2 py-1 text-[10px] uppercase tracking-wide text-violet-300">
                          {item.category}
                        </span>
                        <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
                          {item.content}
                        </p>
                        <p className="mt-2 text-[10px] text-slate-500">
                          Saved {new Date(item.created_at).toLocaleString()}
                        </p>
                      </div>
                      <button
                        onClick={() => removeMemory(item.id)}
                        disabled={memoryBusy}
                        aria-label="Delete memory"
                        title="Delete memory"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-40"
                      >
                        <Trash2 size={15} />
                      </button>
                    </article>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {foldersOpen && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
          <section className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111321] p-5 text-white shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">Chat folders</h2><button onClick={() => setFoldersOpen(false)} aria-label="Close folders" className="rounded-lg p-2 text-slate-400 hover:bg-white/10"><X size={18}/></button></div>
            <div className="mb-4 flex gap-2"><input value={folderDraft} onChange={e => setFolderDraft(e.target.value)} maxLength={60} placeholder="New folder name" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm outline-none focus:border-violet-400/50"/><button onClick={addFolder} disabled={!folderDraft.trim() || folderBusy} className="rounded-xl bg-violet-600 px-4 text-xs font-semibold disabled:opacity-40">Create</button></div>
            <p className="mb-3 text-xs text-slate-400">Choose a folder for the current chat from the Folder selector in the header. Deleting a folder keeps its conversations.</p>
            {folderError && <p className="mb-3 rounded-lg bg-red-500/10 p-2 text-xs text-red-300">{folderError}</p>}
            <div className="max-h-64 space-y-2 overflow-y-auto">{folders.length ? folders.map(folder => <div key={folder.id} className="flex items-center justify-between rounded-xl border border-white/[.07] bg-white/[.025] px-3 py-2.5"><div><p className="text-sm">{folder.name}</p><p className="text-[10px] text-slate-500">{folder.conversation_count ?? 0} chats</p></div><button onClick={() => void removeFolder(folder.id)} disabled={folderBusy} className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-300" aria-label={`Delete ${folder.name}`}><Trash2 size={15}/></button></div>) : <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">No folders yet. Create your first folder above.</p>}</div>
          </section>
        </div>
      )}

      {searchOpen && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
          <section className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#111321] p-5 text-white shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">Search across chats</h2><button onClick={() => setSearchOpen(false)} aria-label="Close search" className="rounded-lg p-2 text-slate-400 hover:bg-white/10"><X size={18}/></button></div>
            <form onSubmit={e => { e.preventDefault(); void runChatSearch(); }} className="mb-3 flex gap-2"><input autoFocus value={chatQuery} onChange={e => setChatQuery(e.target.value)} placeholder="Search words in chat titles and messages..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-violet-400/50"/><button disabled={!chatQuery.trim() || chatSearchBusy} className="rounded-xl bg-violet-600 px-4 text-xs font-semibold disabled:opacity-40">{chatSearchBusy ? "Searching..." : "Search"}</button></form>
            {chatSearchError && <p className="mb-3 rounded-lg bg-red-500/10 p-2 text-xs text-red-300">{chatSearchError}</p>}
            <div className="max-h-[55vh] space-y-2 overflow-y-auto">{chatResults.length ? chatResults.map((result, index) => <button key={`${result.conversation_id}-${index}`} onClick={() => { setActiveId(result.conversation_id); setSearchOpen(false); }} className="block w-full rounded-xl border border-white/[.07] bg-white/[.025] p-3 text-left transition hover:bg-white/[.06]"><p className="mb-1 text-xs font-semibold text-violet-300">{result.title}</p><p className="line-clamp-3 whitespace-pre-wrap text-xs leading-5 text-slate-300">{result.content || "Conversation title match"}</p><p className="mt-2 text-[10px] text-slate-500">{result.role ? `${result.role} message` : "Title match"}</p></button>) : <p className="rounded-xl border border-dashed border-white/10 p-7 text-center text-xs text-slate-500">Search your previous conversation titles and messages.</p>}</div>
          </section>
        </div>
      )}

      <Settings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onThemeChange={setTheme}
      />
    </main>
  );
}
