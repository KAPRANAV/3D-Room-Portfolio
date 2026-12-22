import { useState } from 'react';
import { getNodePath, type VfsNode } from '../../../data/filesystem';
import { RetroIcon } from '../RetroIcons';
import { soundEngine } from '../../../audio/soundEngine';

interface ExplorerProps {
  nodes: VfsNode[];
  onCreateNode: (parentId: string, type: 'folder' | 'file', name: string) => void;
  onDeleteNode: (id: string) => void;
  onOpenFile: (node: VfsNode) => void;
  onOpenApp: (appId: string) => void;
}

export function ExplorerApp({ nodes, onCreateNode, onDeleteNode, onOpenFile, onOpenApp }: ExplorerProps) {
  const [currentFolderId, setCurrentFolderId] = useState('dir-root');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState<'folder' | 'file' | null>(null);

  const folders = nodes.filter((n) => n.type === 'folder' && !n.deleted);
  const currentChildren = nodes.filter((n) => n.parentId === currentFolderId && !n.deleted);
  const currentNode = nodes.find((n) => n.id === currentFolderId);

  const handleUp = () => {
    if (currentNode?.parentId) {
      soundEngine.playClick();
      setCurrentFolderId(currentNode.parentId);
      setSelectedId(null);
    }
  };

  const handleActivate = (node: VfsNode) => {
    soundEngine.playDoubleClick();
    if (node.type === 'folder') {
      setCurrentFolderId(node.id);
      setSelectedId(null);
    } else if (node.type === 'shortcut' && node.targetApp) {
      onOpenApp(node.targetApp);
    } else {
      onOpenFile(node);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creating || !newName.trim()) return;
    const clean = newName.trim();
    const finalName = creating === 'file' && !clean.includes('.') ? `${clean}.txt` : clean;
    onCreateNode(currentFolderId, creating, finalName);
    setCreating(null);
    setNewName('');
    soundEngine.playNotify();
  };

  return (
    <div className="flex-1 flex flex-col min-h-0" style={{ background: 'var(--win-face)' }}>
      {/* Toolbar */}
      <div className="flex items-center gap-1.5 px-2 py-1 border-b flex-wrap shrink-0" style={{ borderColor: 'var(--win-shadow)' }}>
        <button
          type="button"
          disabled={!currentNode?.parentId}
          onClick={handleUp}
          className="win-btn px-2 py-0.5 text-[11px]"
        >
          ↑ Up
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setCreating('folder');
            setNewName('New Folder');
          }}
          className="win-btn px-2 py-0.5 text-[11px]"
        >
          + Folder
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setCreating('file');
            setNewName('note.txt');
          }}
          className="win-btn px-2 py-0.5 text-[11px]"
        >
          + File
        </button>
        <button
          type="button"
          disabled={!selectedId || nodes.find((n) => n.id === selectedId)?.system}
          onClick={() => {
            if (selectedId) {
              soundEngine.playClick();
              onDeleteNode(selectedId);
              setSelectedId(null);
            }
          }}
          className="win-btn px-2 py-0.5 text-[11px]"
        >
          Delete
        </button>
      </div>

      {/* Address bar */}
      <div className="flex items-center gap-2 px-2 py-1 border-b shrink-0" style={{ borderColor: 'var(--win-shadow)' }}>
        <span className="text-[11px]" style={{ color: 'var(--win-text-muted)' }}>
          Address
        </span>
        <div className="flex-1 win-bevel-in px-2 py-0.5 text-[11px] font-mono truncate" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
          {getNodePath(nodes, currentFolderId)}
        </div>
      </div>

      {/* Create inline bar */}
      {creating && (
        <form onSubmit={handleCreateSubmit} className="flex items-center gap-2 px-2 py-1.5 border-b shrink-0" style={{ borderColor: 'var(--win-shadow)' }}>
          <span className="text-[11px] font-semibold">New {creating}:</span>
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="win-bevel-in px-1.5 py-0.5 text-[11px] outline-none flex-1"
            style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}
          />
          <button type="submit" className="win-btn px-2 py-0.5 text-[11px] font-semibold">
            Create
          </button>
          <button type="button" onClick={() => setCreating(null)} className="win-btn px-2 py-0.5 text-[11px]">
            Cancel
          </button>
        </form>
      )}

      {/* Split panes */}
      <div className="flex-1 min-h-0 grid grid-cols-[150px_1fr] gap-1.5 p-1.5">
        {/* Left folder tree */}
        <div className="win-bevel-in p-1.5 overflow-y-auto win-scrollbar space-y-0.5" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
          {folders.map((f) => {
            const depth = f.id === 'dir-root' ? 0 : f.parentId === 'dir-root' ? 1 : 2;
            const active = f.id === currentFolderId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCurrentFolderId(f.id);
                  setSelectedId(null);
                }}
                style={{
                  paddingLeft: `${6 + depth * 12}px`,
                  background: active ? 'var(--win-accent)' : 'transparent',
                  color: active ? 'var(--win-accent-text)' : 'var(--win-text)',
                }}
                className="w-full text-left py-1 pr-1 flex items-center gap-1.5 text-[11px] truncate cursor-pointer"
              >
                <span className="shrink-0">
                  <RetroIcon id="folder" size={14} />
                </span>
                <span className="truncate">{f.name}</span>
              </button>
            );
          })}
        </div>

        {/* Right item list */}
        <div className="win-bevel-in p-2 overflow-y-auto win-scrollbar" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
          {currentChildren.length === 0 ? (
            <div className="text-[11.5px] p-4 text-center" style={{ color: 'var(--win-text-muted)' }}>
              This folder is empty.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {currentChildren.map((node) => {
                const isSel = selectedId === node.id;
                const iconId =
                  node.type === 'folder' ? 'folder' : node.targetApp ? node.targetApp : 'file';
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedId(node.id);
                    }}
                    onDoubleClick={() => handleActivate(node)}
                    className="p-2 flex flex-col items-center gap-1 text-center cursor-pointer"
                    style={{
                      background: isSel ? 'var(--win-accent)' : 'transparent',
                      color: isSel ? 'var(--win-accent-text)' : 'var(--win-text)',
                    }}
                  >
                    <RetroIcon id={iconId} size={30} />
                    <span className="text-[11px] leading-tight break-all line-clamp-2">{node.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Status bar */}
      <div className="text-[10.5px] px-2 py-0.5 border-t flex justify-between shrink-0" style={{ borderColor: 'var(--win-shadow)', color: 'var(--win-text-muted)' }}>
        <span>{currentChildren.length} object(s)</span>
        <span>Double-click to open</span>
      </div>
    </div>
  );
}

interface NotepadProps {
  fileNode: VfsNode | null;
  onSaveFile: (id: string, content: string) => void;
}

export function NotepadApp({ fileNode, onSaveFile }: NotepadProps) {
  const [text, setText] = useState(
    fileNode?.content ??
      'Welcome to Notepad!\n\nOpen any .txt or .md file from Windows Explorer to view and edit it here.\nEverything you save persists inside your session filesystem.'
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = () => {
    if (!fileNode) {
      soundEngine.playErrorDing();
      return;
    }
    onSaveFile(fileNode.id, text);
    soundEngine.playNotify();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex items-center justify-between px-2 py-1 border-b shrink-0" style={{ borderColor: 'var(--win-shadow)' }}>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleSave} className="win-btn px-2.5 py-0.5 text-[11px] font-semibold">
            Save
          </button>
          <span className="text-[11px]" style={{ color: 'var(--win-text-muted)' }}>
            {fileNode ? fileNode.name : 'Untitled.txt'}
          </span>
        </div>
        {savedNotice && <span className="text-[11px] font-semibold">Saved!</span>}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="flex-1 win-bevel-in p-2.5 font-mono text-[12px] leading-[1.5] outline-none resize-none win-scrollbar"
        style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}
        spellCheck={false}
      />
    </div>
  );
}

interface RecycleBinProps {
  nodes: VfsNode[];
  onRestore: (id: string) => void;
  onEmpty: () => void;
}

export function RecycleBinApp({ nodes, onRestore, onEmpty }: RecycleBinProps) {
  const deleted = nodes.filter((n) => n.deleted);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex items-center gap-2 px-2 py-1.5 border-b shrink-0" style={{ borderColor: 'var(--win-shadow)' }}>
        <button
          type="button"
          disabled={deleted.length === 0}
          onClick={() => {
            soundEngine.playNotify();
            onEmpty();
          }}
          className="win-btn px-2.5 py-0.5 text-[11px] font-semibold"
        >
          Empty Recycle Bin
        </button>
        <span className="text-[11px]" style={{ color: 'var(--win-text-muted)' }}>
          {deleted.length} deleted item(s)
        </span>
      </div>

      <div className="flex-1 win-bevel-in p-3 overflow-y-auto win-scrollbar" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
        {deleted.length === 0 ? (
          <div className="text-center py-10 text-[12px]" style={{ color: 'var(--win-text-muted)' }}>
            The Recycle Bin is empty.
          </div>
        ) : (
          <div className="space-y-1.5">
            {deleted.map((node) => (
              <div
                key={node.id}
                className="flex items-center justify-between gap-2 p-2 win-bevel-panel"
                style={{ background: 'var(--win-surface-alt)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <RetroIcon id={node.type === 'folder' ? 'folder' : 'file'} size={20} />
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold truncate">{node.name}</div>
                    <div className="text-[10px]" style={{ color: 'var(--win-text-muted)' }}>
                      Deleted · {node.modified}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onRestore(node.id);
                  }}
                  className="win-btn px-2.5 py-0.5 text-[11px] shrink-0"
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
