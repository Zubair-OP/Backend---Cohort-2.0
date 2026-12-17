import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  sidebarCollapsed: false, // desktop rail
  mobileSidebarOpen: false, // mobile drawer
  chats: [],
  chatsLoaded: false,
  currentChatId: null,
  messages: [],
  threadLoading: false,
  isStreaming: false,
  streamingMessageId: null,
};

// Server messages use role "ai" and _id; the UI uses "assistant" and id.
export function normalizeMessage(message) {
  return {
    id: message._id || message.id,
    role: message.role === "user" ? "user" : "assistant",
    content: message.content || "",
    sources: message.sources || [],
    status: "done",
    createdAt: message.createdAt,
  };
}

export const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    setSidebarCollapsed: (state, action) => {
      state.sidebarCollapsed = action.payload;
    },
    setMobileSidebarOpen: (state, action) => {
      state.mobileSidebarOpen = action.payload;
    },
    setChats: (state, action) => {
      state.chats = action.payload;
      state.chatsLoaded = true;
    },
    upsertChat: (state, action) => {
      const chat = action.payload;
      const rest = state.chats.filter((c) => c._id !== chat._id);
      const existing = state.chats.find((c) => c._id === chat._id);
      state.chats = [{ ...existing, ...chat, updatedAt: new Date().toISOString() }, ...rest];
    },
    removeChat: (state, action) => {
      state.chats = state.chats.filter((chat) => chat._id !== action.payload);
    },
    setCurrentChatId: (state, action) => {
      state.currentChatId = action.payload;
    },
    setThreadLoading: (state, action) => {
      state.threadLoading = action.payload;
    },
    setMessages: (state, action) => {
      state.messages = action.payload;
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    updateMessage: (state, action) => {
      const { id, changes } = action.payload;
      const message = state.messages.find((item) => item.id === id);
      if (message) Object.assign(message, changes);
    },
    appendToMessage: (state, action) => {
      const { id, text } = action.payload;
      const message = state.messages.find((item) => item.id === id);
      if (message) {
        message.content += text;
        message.status = "writing";
      }
    },
    removeMessages: (state, action) => {
      const ids = new Set(action.payload);
      state.messages = state.messages.filter((m) => !ids.has(m.id));
    },
    setStreaming: (state, action) => {
      state.isStreaming = Boolean(action.payload);
      state.streamingMessageId = action.payload || null;
    },
    resetChat: () => initialState,
  },
});

export const {
  setSidebarCollapsed,
  setMobileSidebarOpen,
  setChats,
  upsertChat,
  removeChat,
  setCurrentChatId,
  setThreadLoading,
  setMessages,
  addMessage,
  updateMessage,
  appendToMessage,
  removeMessages,
  setStreaming,
  resetChat,
} = chatSlice.actions;

export default chatSlice.reducer;
