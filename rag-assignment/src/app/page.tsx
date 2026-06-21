'use client';

import { useCallback, useEffect, useState } from 'react';
import { UIMessage } from 'ai';
import { DocumentSelector } from '@/components/DocumentSelector';
import { ChatPanel } from '@/components/ChatPanel';
import { UploadZone } from '@/components/UploadZone';
import { HistorySidebar } from '@/components/HistorySidebar';

interface Document {
  id: string;
  name: string;
  fileType: string;
  createdAt: string | null;
}

interface Conversation {
  id: string;
  documentId: string;
  createdAt: string | null;
}

export default function Home() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);

  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [convoLoading, setConvoLoading] = useState(false);

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>([]);

  const fetchDocuments = useCallback(async () => {
    setDocsLoading(true);
    try {
      const res = await fetch('/api/documents');
      const data = await res.json();
      setDocuments(data.documents ?? []);
    } catch {
      /* ignore */
    } finally {
      setDocsLoading(false);
    }
  }, []);

  const fetchConversations = useCallback(async (documentId: string) => {
    setConvoLoading(true);
    try {
      const res = await fetch(`/api/conversations?documentId=${documentId}`);
      const data = await res.json();
      setConversations(data.conversations ?? []);
    } catch {
      /* ignore */
    } finally {
      setConvoLoading(false);
    }
  }, []);

  const startNewConversation = useCallback(async (documentId: string) => {
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId }),
    });
    const data = await res.json();
    const conv: Conversation = data.conversation;
    setActiveConversationId(conv.id);
    setInitialMessages([]);
    setConversations((prev) => [conv, ...prev]);
  }, []);

  const loadConversation = useCallback(async (conversationId: string) => {
    setActiveConversationId(conversationId);
    try {
      const res = await fetch(`/api/history/${conversationId}`);
      const data = await res.json();
      setInitialMessages(data.messages ?? []);
    } catch {
      setInitialMessages([]);
    }
  }, []);

  const handleDeleteConversation = useCallback(
    async (conversationId: string) => {
      await fetch(`/api/conversations/${conversationId}`, { method: 'DELETE' });
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== conversationId);
        if (activeConversationId === conversationId) {
          if (remaining.length > 0) {
            loadConversation(remaining[0].id);
          } else {
            setActiveConversationId(null);
            setInitialMessages([]);
          }
        }
        return remaining;
      });
    },
    [activeConversationId, loadConversation],
  );

  const handleDocumentSelect = useCallback(
    async (documentId: string) => {
      setSelectedDocumentId(documentId);
      setActiveConversationId(null);
      setInitialMessages([]);
      await fetchConversations(documentId);
      await startNewConversation(documentId);
    },
    [fetchConversations, startNewConversation],
  );

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  return (
    <div className="flex h-screen overflow-hidden bg-white font-sans">
      {/* Left sidebar */}
      <aside className="w-64 shrink-0 flex flex-col border-r border-gray-200 bg-gray-50">
        <div className="p-4 border-b border-gray-200">
          <h1 className="text-base font-semibold text-gray-900">RAG Chat</h1>
          <p className="text-xs text-gray-500 mt-0.5">Upload & chat with documents</p>
        </div>

        <UploadZone onUploadSuccess={fetchDocuments} />

        <div className="px-3 pb-1 pt-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Documents
          </p>
        </div>

        <div className="flex-1 overflow-y-auto">
          <DocumentSelector
            documents={documents}
            selectedDocumentId={selectedDocumentId}
            onSelect={handleDocumentSelect}
            loading={docsLoading}
          />
        </div>

        {selectedDocumentId && (
          <div className="border-t border-gray-200 pt-2">
            <div className="px-3 pb-1 pt-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                History
              </p>
            </div>
            <HistorySidebar
              conversations={conversations}
              selectedConversationId={activeConversationId}
              onSelect={loadConversation}
              onDelete={handleDeleteConversation}
              onNewChat={() => startNewConversation(selectedDocumentId)}
              loading={convoLoading}
            />
          </div>
        )}
      </aside>

      {/* Main chat area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {!selectedDocumentId || !activeConversationId ? (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-12 h-12 mx-auto mb-3 opacity-30"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              <p className="text-sm font-medium">Select or upload a document to start chatting</p>
            </div>
          </div>
        ) : (
          <ChatPanel
            key={activeConversationId}
            documentId={selectedDocumentId}
            conversationId={activeConversationId}
            initialMessages={initialMessages}
          />
        )}
      </main>
    </div>
  );
}
