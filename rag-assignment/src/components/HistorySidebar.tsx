'use client';

import { useState } from 'react';

interface Conversation {
  id: string;
  documentId: string;
  createdAt: string | null;
}

interface HistorySidebarProps {
  conversations: Conversation[];
  selectedConversationId: string | null;
  onSelect: (conversationId: string) => void;
  onDelete: (conversationId: string) => Promise<void>;
  onNewChat: () => void;
  loading: boolean;
}

export function HistorySidebar({
  conversations,
  selectedConversationId,
  onSelect,
  onDelete,
  onNewChat,
  loading,
}: HistorySidebarProps) {
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  async function handleDelete(conversationId: string) {
    setDeletingIds((prev) => new Set(prev).add(conversationId));
    try {
      await onDelete(conversationId);
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(conversationId);
        return next;
      });
    }
  }

  return (
    <div className="space-y-1 px-2">
      <button
        onClick={onNewChat}
        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-blue-600 hover:bg-blue-50 transition-colors"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4 shrink-0"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        New Chat
      </button>

      {loading && (
        <p className="px-3 py-1 text-xs text-gray-400 animate-pulse">
          Loading…
        </p>
      )}

      {!loading && conversations.length === 0 && (
        <p className="px-3 py-1 text-xs text-gray-400">No past chats.</p>
      )}

      {conversations.map((conv, i) => {
        const label = conv.createdAt
          ? new Date(conv.createdAt).toLocaleString(undefined, {
              dateStyle: 'short',
              timeStyle: 'short',
            })
          : `Chat ${i + 1}`;

        const isActive = selectedConversationId === conv.id;
        const isDeleting = deletingIds.has(conv.id);

        return (
          <div
            key={conv.id}
            className={`group flex items-center rounded-lg transition-colors ${
              isActive ? 'bg-gray-200' : 'hover:bg-gray-100'
            }`}
          >
            <button
              onClick={() => onSelect(conv.id)}
              disabled={isDeleting}
              className={`flex-1 text-left px-3 py-2 text-xs truncate ${
                isActive ? 'font-semibold text-gray-900' : 'text-gray-600'
              } disabled:opacity-50`}
            >
              {label}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(conv.id);
              }}
              disabled={isDeleting}
              aria-label="Delete conversation"
              className="opacity-0 group-hover:opacity-100 shrink-0 mr-1 p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all disabled:opacity-30"
            >
              {isDeleting ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3 h-3 animate-spin"
                >
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3 h-3"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6" />
                  <path d="M14 11v6" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}
