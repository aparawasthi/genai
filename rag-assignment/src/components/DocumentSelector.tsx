'use client';

interface Document {
  id: string;
  name: string;
  fileType: string;
  createdAt: string | null;
}

interface DocumentSelectorProps {
  documents: Document[];
  selectedDocumentId: string | null;
  onSelect: (documentId: string) => void;
  loading: boolean;
}

export function DocumentSelector({
  documents,
  selectedDocumentId,
  onSelect,
  loading,
}: DocumentSelectorProps) {
  if (loading) {
    return (
      <div className="px-3 py-2 text-xs text-gray-400 animate-pulse">
        Loading documents…
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="px-3 py-2 text-xs text-gray-400">
        No documents yet. Upload one above.
      </div>
    );
  }

  return (
    <ul className="space-y-1 px-2 pb-2">
      {documents.map((doc) => (
        <li key={doc.id}>
          <button
            onClick={() => onSelect(doc.id)}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors truncate ${
              selectedDocumentId === doc.id
                ? 'bg-blue-600 text-white font-medium'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
            title={doc.name}
          >
            <span className="block truncate">{doc.name}</span>
            <span
              className={`block text-xs mt-0.5 ${
                selectedDocumentId === doc.id ? 'text-blue-200' : 'text-gray-400'
              }`}
            >
              {doc.fileType.toUpperCase()}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
