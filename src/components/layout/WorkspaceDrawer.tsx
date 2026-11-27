import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Download,
  FileText,
  HelpCircle,
  Plus,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CURRICULUM_MODULES } from '../../data/curriculum';
import { useWorkspace } from '../../state/WorkspaceContext';
import { downloadTextFile } from '../../utils/export';
import { downloadZipArchive } from '../../utils/zipArchive';
import { Modal } from '../common/Modal';
import { Tabs } from '../common/Tabs';

export const WorkspaceDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const {
    state,
    setSectionNote,
    addTask,
    toggleTask,
    deleteTask,
    addQuestion,
    toggleQuestionResolved,
    deleteQuestion,
    upsertDecision,
    deleteDecision,
    deleteQuery,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetWorkspace,
    navigateTo,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState('notes');
  const [taskInput, setTaskInput] = useState('');
  const [questionInput, setQuestionInput] = useState('');
  const [decItem, setDecItem] = useState('');
  const [decStatus, setDecStatus] = useState<'Keep' | 'Revise' | 'Reject' | 'Review'>('Review');
  const [decRationale, setDecRationale] = useState('');

  const [pendingImportJson, setPendingImportJson] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  if (!open) return null;

  const activeMod =
    CURRICULUM_MODULES.find((m) => m.id === state.activeModuleId) ||
    CURRICULUM_MODULES[0];
  const noteKey = `${activeMod.id}:general`;
  const currentNote = state.sectionNotes[noteKey] || '';

  const handleExportMarkdown = () => {
    const lines: string[] = [
      '# Research Intelligence Lab — Personal Workspace Export',
      `Exported: ${new Date().toISOString()}`,
      '',
      '## Module Notes',
      ...Object.entries(state.sectionNotes)
        .filter(([, v]) => v.trim())
        .map(([k, v]) => `### ${k}\n${v}\n`),
      '## Research Tasks',
      ...state.tasks.map((t) => `- [${t.done ? 'x' : ' '}] (${t.moduleId}) ${t.text}`),
      '',
      '## Unresolved Methodological Questions',
      ...state.unresolvedQuestions.map(
        (q) => `- [${q.resolved ? 'RESOLVED' : 'OPEN'}] (${q.moduleId}) ${q.question}`,
      ),
      '',
      '## Decision Register',
      ...state.decisions.map(
        (d) => `- [${d.status}] ${d.stage} — ${d.item} | Rationale: ${d.rationale}`,
      ),
    ];
    downloadTextFile('slr-workspace-notes.md', lines.join('\n'), 'text/markdown;charset=utf-8');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      try {
        const parsed = JSON.parse(content);
        if (!parsed || typeof parsed.version !== 'number' || !parsed.moduleStatus) {
          setImportError('File does not match Research Intelligence Lab JSON schema.');
          return;
        }
        setPendingImportJson(content);
      } catch {
        setImportError('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const confirmImport = () => {
    if (!pendingImportJson) return;
    const res = importWorkspaceJson(pendingImportJson);
    if (res.ok) {
      setImportSuccess(res.summary || 'Workspace restored successfully.');
      setPendingImportJson(null);
    } else {
      setImportError(res.error || 'Import failed.');
      setPendingImportJson(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#101B2B]/50 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Personal Research Workspace
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Local persistence across notes, tasks, decisions, queries & JSON backups
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close workspace drawer"
            className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'notes', label: 'Notes' },
              {
                id: 'tasks',
                label: 'Tasks & Questions',
                badge:
                  state.tasks.filter((t) => !t.done).length +
                  state.unresolvedQuestions.filter((q) => !q.resolved).length,
              },
              { id: 'decisions', label: 'Decisions & Queries' },
              { id: 'backup', label: 'Export / Backup' },
            ]}
          />

          {activeTab === 'notes' ? (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                  Active Module Note — {activeMod.shortTitle}
                </label>
                <textarea
                  rows={6}
                  value={currentNote}
                  onChange={(e) => setSectionNote(noteKey, e.target.value)}
                  placeholder="Record methodological reflections, source verification notes, or follow-ups for this module..."
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                />
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Saved Bookmarks ({state.bookmarks.length})
                </h4>
                {state.bookmarks.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No bookmarks yet. Use the Bookmark button in any module header.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {state.bookmarks.map((bm) => (
                      <li key={bm.id}>
                        <button
                          type="button"
                          onClick={() => {
                            navigateTo(bm.moduleId, bm.sectionId || null, bm.title);
                            onClose();
                          }}
                          className="flex w-full items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
                        >
                          <span>{bm.title}</span>
                          <span className="font-mono-code text-[10px] text-[var(--accent-teal)]">
                            {bm.moduleId.toUpperCase()}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : null}

          {activeTab === 'tasks' ? (
            <div className="space-y-6">
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                  Research Action Tasks
                </h4>
                <div className="mb-3 flex gap-2">
                  <input
                    type="text"
                    value={taskInput}
                    onChange={(e) => setTaskInput(e.target.value)}
                    placeholder="Add task (e.g., Audit 15 AI EXCLUDE rows in Stage 5)..."
                    className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--accent-teal)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addTask(taskInput, activeMod.id);
                      setTaskInput('');
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-teal)] px-3 py-2 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                <ul className="space-y-1.5">
                  {state.tasks.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                    >
                      <button type="button" onClick={() => toggleTask(t.id)}>
                        {t.done ? (
                          <CheckSquare className="h-4 w-4 text-[var(--accent-teal)]" />
                        ) : (
                          <Square className="h-4 w-4 text-[var(--text-muted)]" />
                        )}
                      </button>
                      <span
                        className={`flex-1 ${
                          t.done ? 'line-through text-[var(--text-muted)]' : ''
                        }`}
                      >
                        {t.text}
                      </span>
                      <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                        {t.moduleId}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteTask(t.id)}
                        aria-label="Delete task"
                        className="text-[var(--text-muted)] hover:text-[var(--status-error)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                  {state.tasks.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No tasks added yet.</p>
                  ) : null}
                </ul>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-amber-ink)]">
                  Unresolved Methodological Questions
                </h4>
                <div className="mb-3 flex gap-2">
                  <input
                    type="text"
                    value={questionInput}
                    onChange={(e) => setQuestionInput(e.target.value)}
                    placeholder="Log unresolved question or ambiguity to verify..."
                    className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--accent-teal)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addQuestion(questionInput, activeMod.id);
                      setQuestionInput('');
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>Log</span>
                  </button>
                </div>
                <ul className="space-y-1.5">
                  {state.unresolvedQuestions.map((q) => (
                    <li
                      key={q.id}
                      className="flex items-center gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                    >
                      <button type="button" onClick={() => toggleQuestionResolved(q.id)}>
                        {q.resolved ? (
                          <CheckSquare className="h-4 w-4 text-[var(--status-success)]" />
                        ) : (
                          <HelpCircle className="h-4 w-4 text-[var(--accent-amber-ink)]" />
                        )}
                      </button>
                      <span
                        className={`flex-1 ${
                          q.resolved ? 'line-through text-[var(--text-muted)]' : ''
                        }`}
                      >
                        {q.question}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteQuestion(q.id)}
                        aria-label="Delete question"
                        className="text-[var(--text-muted)] hover:text-[var(--status-error)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                  {state.unresolvedQuestions.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      No unresolved questions logged.
                    </p>
                  ) : null}
                </ul>
              </div>
            </div>
          ) : null}

          {activeTab === 'decisions' ? (
            <div className="space-y-5">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                  Record Methodological Decision
                </h4>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={decItem}
                    onChange={(e) => setDecItem(e.target.value)}
                    placeholder="Decision subject (e.g., Exclude non-peer-reviewed blogs in Stage 5)"
                    className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <select
                      value={decStatus}
                      onChange={(e) =>
                        setDecStatus(e.target.value as 'Keep' | 'Revise' | 'Reject' | 'Review')
                      }
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold"
                    >
                      <option value="Keep">Keep</option>
                      <option value="Revise">Revise</option>
                      <option value="Reject">Reject</option>
                      <option value="Review">Further Review</option>
                    </select>
                    <input
                      type="text"
                      value={decRationale}
                      onChange={(e) => setDecRationale(e.target.value)}
                      placeholder="Source-grounded rationale..."
                      className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!decItem.trim()) return;
                      upsertDecision({
                        stage: activeMod.shortTitle,
                        item: decItem.trim(),
                        status: decStatus,
                        rationale: decRationale.trim() || 'Recorded by researcher.',
                      });
                      setDecItem('');
                      setDecRationale('');
                    }}
                    className="rounded bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Save Decision
                  </button>
                </div>
              </div>

              <ul className="space-y-2">
                {state.decisions.map((d) => (
                  <li
                    key={d.id}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code font-bold text-[var(--accent-teal)]">
                        {d.status.toUpperCase()} · {d.stage}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteDecision(d.id)}
                        className="text-[var(--text-muted)] hover:text-[var(--status-error)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{d.item}</p>
                    <p className="mt-0.5 text-[var(--text-secondary)]">{d.rationale}</p>
                  </li>
                ))}
              </ul>

              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Saved Boolean Queries ({state.savedQueries.length})
                </h4>
                {state.savedQueries.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    Build and save Boolean queries in Module 05.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {state.savedQueries.map((q) => (
                      <li
                        key={q.id}
                        className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <strong>
                            {q.name} ({q.framework})
                          </strong>
                          <button
                            type="button"
                            onClick={() => deleteQuery(q.id)}
                            className="text-[var(--text-muted)] hover:text-[var(--status-error)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <pre className="font-mono-code mt-1 whitespace-pre-wrap text-[11px] text-[var(--text-secondary)]">
                          {q.query}
                        </pre>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : null}

          {activeTab === 'backup' ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <h4 className="text-sm font-bold text-[var(--text-primary)]">
                  Export Workspace Data
                </h4>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Download a complete JSON snapshot (for backup/restore) or a readable Markdown summary of notes, tasks, and decisions.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadZipArchive('ril-workspace-export.zip', [
                        { path: 'slr-workspace-backup.json', content: exportWorkspaceJson() },
                        {
                          path: 'notes/section-notes.json',
                          content: JSON.stringify(state.sectionNotes, null, 2),
                        },
                        {
                          path: 'tasks-and-decisions.json',
                          content: JSON.stringify(
                            {
                              tasks: state.tasks,
                              decisions: state.decisions,
                              unresolvedQuestions: state.unresolvedQuestions,
                            },
                            null,
                            2,
                          ),
                        },
                        {
                          path: 'hllr-verification-state.json',
                          content: JSON.stringify(state.labData.hllr || {}, null, 2),
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3 py-2 text-xs font-semibold text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export Workspace (.zip)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        'slr-workspace-backup.json',
                        exportWorkspaceJson(),
                        'application/json;charset=utf-8',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export Full JSON Backup</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Export Notes (Markdown)</span>
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <h4 className="text-sm font-bold text-[var(--text-primary)]">
                  Restore Workspace from JSON
                </h4>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Validated schema check before overwriting current browser state.
                </p>
                <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Select JSON Backup File</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>

                {importError ? (
                  <p className="mt-2 text-xs font-semibold text-[var(--status-error)]">
                    {importError}
                  </p>
                ) : null}
                {importSuccess ? (
                  <p className="mt-2 text-xs font-semibold text-[var(--status-success)]">
                    {importSuccess}
                  </p>
                ) : null}
              </div>

              <div className="rounded-lg border border-[var(--status-error)]/30 bg-[var(--status-error-soft)] p-4">
                <h4 className="text-sm font-bold text-[var(--status-error)]">
                  Reset Local Workspace
                </h4>
                <p className="mt-1 text-xs text-[var(--text-primary)]">
                  Clears all saved checklists, notes, extraction rows, and module progress in this browser.
                </p>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="mt-3 rounded-md bg-[var(--status-error)] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Reset All Workspace Data
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <Modal
        open={!!pendingImportJson}
        onClose={() => setPendingImportJson(null)}
        title="Confirm Workspace Restore"
        subtitle="Restoring from JSON will replace your current local progress, notes, and lab entries."
      >
        <div className="space-y-4 text-sm">
          <div className="flex items-start gap-2.5 rounded-md border border-[var(--status-warning)]/35 bg-[var(--status-warning-soft)] p-3 text-xs">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--status-warning)]" />
            <span>
              Schema validated successfully. Export your current workspace JSON first if you wish to keep existing edits.
            </span>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPendingImportJson(null)}
              className="rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmImport}
              className="rounded-md bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Confirm Overwrite & Restore
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Confirm Destructive Workspace Reset"
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-secondary)]">
            This will permanently erase all saved notes, checklists, extraction rows, AI disclosure logs, and progress statuses in localStorage.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetWorkspace();
                setConfirmResetOpen(false);
              }}
              className="rounded-md bg-[var(--status-error)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Yes, Reset Workspace
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
