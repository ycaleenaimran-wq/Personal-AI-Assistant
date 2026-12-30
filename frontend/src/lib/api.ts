const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export type Conversation = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  folder_id?: number | null;
};

export type Message = {
  role: "user" | "assistant";
  content: string;
  created_at?: string;
};

export type Memory = {
  id: number;
  content: string;
  category: string;
  created_at: string;
  updated_at: string;
};

export type DocumentItem = {
  id: number;
  filename: string;
  file_type: string;
  characters: number;
  created_at: string;
};

export type ChatFolder = {
  id: number;
  name: string;
  created_at: string;
  conversation_count?: number;
};

export type ChatSearchResult = {
  conversation_id: string;
  title: string;
  updated_at: string;
  role: "user" | "assistant" | null;
  content: string | null;
  created_at: string | null;
};

export type StreamEvent =
  | { type: "start"; conversation_id: string; model: string }
  | { type: "token"; content: string }
  | { type: "done" }
  | { type: "error"; message: string };

function getErrorMessage(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value;
  if (value && typeof value === "object") {
    const data = value as Record<string, unknown>;
    for (const key of ["message", "detail", "error"]) {
      const candidate = data[key];
      if (typeof candidate === "string" && candidate.trim()) return candidate;
    }
    try {
      return JSON.stringify(value);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(typeof window !== "undefined" && localStorage.getItem("myai_token")
        ? { Authorization: `Bearer ${localStorage.getItem("myai_token")}` }
        : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(getErrorMessage(error?.detail ?? error, `API error: ${response.status}`));
  }

  return response.json();
}

async function readStream(
  response: Response,
  onEvent: (event: StreamEvent) => void
) {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(getErrorMessage(error?.detail ?? error, `API error: ${response.status}`));
  }

  if (!response.body) throw new Error("Streaming is unavailable.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line) as StreamEvent;
        onEvent(event);
        if (event.type === "error") throw new Error(getErrorMessage(event.message, "The AI stream returned an error."));
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) {
      const event = JSON.parse(buffer) as StreamEvent;
      onEvent(event);
      if (event.type === "error") throw new Error(getErrorMessage(event.message, "The AI stream returned an error."));
    }
  } finally {
    reader.releaseLock();
  }
}

export const api = {
  health: () =>
    request<{
      status: string;
      model: string;
      ollama?: string;
      models?: string[];
    }>("/health"),

  signup: (username: string, password: string) =>
    request<{ success: boolean; token: string; user: { id: number; username: string } }>("/auth/signup", {
      method: "POST", body: JSON.stringify({ username, password }),
    }),

  login: (username: string, password: string) =>
    request<{ success: boolean; token: string; user: { id: number; username: string } }>("/auth/login", {
      method: "POST", body: JSON.stringify({ username, password }),
    }),

  me: () => request<{ id: number; username: string; created_at: string }>("/auth/me"),

  logout: () => request<{ success: boolean }>("/auth/logout", { method: "POST" }),

  getConversations: async () =>
    (await request<{ conversations: Conversation[] }>("/conversations"))
      .conversations,

  createConversation: (title = "New conversation") =>
    request<Conversation>("/conversations", {
      method: "POST",
      body: JSON.stringify({ title }),
    }),

  renameConversation: (id: string, title: string) =>
    request<{ success: boolean }>(`/conversations/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }),

  deleteConversation: (id: string) =>
    request<{ success: boolean }>(`/conversations/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  getHistory: async (id: string) =>
    (await request<{ messages: Message[] }>(
      `/history?conversation_id=${encodeURIComponent(id)}`
    )).messages,

  sendMessage: (id: string, message: string, model?: string) =>
    request<{
      reply: string;
      conversation_id: string;
      model?: string;
    }>("/chat", {
      method: "POST",
      body: JSON.stringify({ conversation_id: id, message, model }),
    }),

  getModels: () =>
    request<{ current_model: string; models: string[] }>("/models"),

  streamMessage: async (
    id: string,
    message: string,
    model: string,
    onEvent: (event: StreamEvent) => void,
    signal?: AbortSignal
  ) => {
    const response = await fetch(`${API_URL}/chat/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(typeof window !== "undefined" && localStorage.getItem("myai_token") ? { Authorization: `Bearer ${localStorage.getItem("myai_token")}` } : {}),
      },
      body: JSON.stringify({ conversation_id: id, message, model }),
      signal,
      cache: "no-store",
    });
    await readStream(response, onEvent);
  },

  regenerateMessage: async (
    id: string,
    model: string,
    onEvent: (event: StreamEvent) => void,
    signal?: AbortSignal
  ) => {
    const response = await fetch(`${API_URL}/chat/regenerate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(typeof window !== "undefined" && localStorage.getItem("myai_token") ? { Authorization: `Bearer ${localStorage.getItem("myai_token")}` } : {}),
      },
      body: JSON.stringify({ conversation_id: id, message: "", model }),
      signal,
      cache: "no-store",
    });
    await readStream(response, onEvent);
  },

  editMessage: (
    id: string,
    messageIndex: number,
    message: string,
    model: string
  ) =>
    request<{
      success: boolean;
      conversation_id: string;
      message: string;
      model: string;
    }>("/chat/edit", {
      method: "POST",
      body: JSON.stringify({
        conversation_id: id,
        message_index: messageIndex,
        message,
        model,
      }),
    }),

  getMemories: async () =>
    (await request<{ memories: Memory[] }>("/memories")).memories,

  createMemory: (content: string, category = "general") =>
    request<{ success: boolean; id: number; content: string }>("/memories", {
      method: "POST",
      body: JSON.stringify({ content, category }),
    }),

  deleteMemory: (id: number) =>
    request<{ success: boolean }>(`/memories/${id}`, {
      method: "DELETE",
    }),

  getDocuments: async () =>
    (await request<{ documents: DocumentItem[] }>("/documents")).documents,

  uploadDocument: async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch(`${API_URL}/documents`, {
      method: "POST",
      headers: typeof window !== "undefined" && localStorage.getItem("myai_token") ? { Authorization: `Bearer ${localStorage.getItem("myai_token")}` } : {},
      body: form,
      cache: "no-store",
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(getErrorMessage(error?.detail ?? error, `Upload failed: ${response.status}`));
    }
    return response.json() as Promise<{
      success: boolean; id: number; filename: string; file_type: string; characters: number;
    }>;
  },

  deleteDocument: (id: number) =>
    request<{ success: boolean }>(`/documents/${id}`, { method: "DELETE" }),

  askDocument: (id: number, question: string, model: string) =>
    request<{ answer: string; document_id: number; filename: string; model: string }>(
      `/documents/${id}/ask`, {
        method: "POST",
        body: JSON.stringify({ question, model }),
      }
    ),

  webSearch: (query: string, model: string) =>
    request<WebSearchResponse>("/web-search", {
      method: "POST",
      body: JSON.stringify({ query, model }),
    }),

  getCustomInstructions: () =>
    request<{ instructions: string }>("/settings/custom-instructions"),

  saveCustomInstructions: (instructions: string) =>
    request<{ success: boolean; instructions: string }>("/settings/custom-instructions", {
      method: "PUT",
      body: JSON.stringify({ instructions }),
    }),

  getFolders: async () =>
    (await request<{ folders: ChatFolder[] }>("/folders")).folders,

  createFolder: (name: string) =>
    request<ChatFolder>("/folders", { method: "POST", body: JSON.stringify({ name }) }),

  deleteFolder: (id: number) =>
    request<{ success: boolean }>(`/folders/${id}`, { method: "DELETE" }),

  moveConversation: (conversationId: string, folderId: number | null) =>
    request<{ success: boolean; folder_id: number | null }>(`/conversations/${encodeURIComponent(conversationId)}/folder`, {
      method: "PATCH", body: JSON.stringify({ folder_id: folderId }),
    }),

  searchChats: (query: string) =>
    request<{ query: string; results: ChatSearchResult[] }>(`/search?q=${encodeURIComponent(query)}`),
};


export type WebSearchResult = {
  title: string;
  url: string;
  snippet: string;
};

export type WebSearchResponse = {
  query: string;
  answer: string;
  results: WebSearchResult[];
  model?: string;
};

