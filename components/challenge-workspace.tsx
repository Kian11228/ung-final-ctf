'use client';
import { useEffect, useState } from 'react';
import { Download, FileText, Eye, Flag, UserRound, CheckCircle2 } from 'lucide-react';
import { useCTFStore } from '@/lib/store';
import { clientVerifyFlag, getAssignedVariant, type FlagVariant } from '@/lib/flag';
import { toast } from '@/components/toast';

interface ChallengeWorkspaceProps {
  slug: string;
  challengeId: string;
  points: number;
  salt: string;
  format: string;
  variants: FlagVariant[];
  files: string[];
  hints: string[];
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export function ChallengeWorkspace({
  slug,
  challengeId,
  points,
  salt,
  format,
  variants,
  files,
  hints,
}: ChallengeWorkspaceProps) {
  const { studentId, studentName, solves, hintsRevealed, setStudentInfo, addSolve, revealHint } = useCTFStore();

  // The store is persisted in localStorage, so wait until the browser has loaded it.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  const [nameInput, setNameInput] = useState('');
  const [idInput, setIdInput] = useState('');
  const [editingId, setEditingId] = useState(false);
  const [flagInput, setFlagInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (!hydrated) return null;

  const solved = solves.some((s) => s.challengeId === challengeId);
  const opened = hintsRevealed[challengeId] ?? [];
  const hasId = studentId.trim().length > 0 && !editingId;
  const variant = hasId ? getAssignedVariant(studentId.trim(), challengeId, variants) : null;

  function saveId(e: React.FormEvent) {
    e.preventDefault();
    const id = idInput.trim();
    if (!id) return;
    setStudentInfo(nameInput.trim(), id);
    setEditingId(false);
    setResult(null);
  }

  async function submitFlag(e: React.FormEvent) {
    e.preventDefault();
    if (!hasId) return;
    setChecking(true);
    const res = await clientVerifyFlag(
      flagInput.trim(),
      salt,
      studentId.trim(),
      challengeId,
      variants,
      new RegExp(`^${format}$`)
    );
    setChecking(false);
    if (res.valid) {
      if (!solved) {
        addSolve({ challengeId, timestamp: new Date().toISOString(), points, timeBonus: 0 });
      }
      setResult({ ok: true, message: `Correct! ${solved ? 'Already solved.' : `+${points} points.`}` });
      toast.success('Correct flag!');
    } else {
      setResult({
        ok: false,
        message:
          res.error === 'Invalid flag format'
            ? 'Invalid format. Flags look like ung{...}.'
            : 'Incorrect flag for your assigned variant.',
      });
    }
  }

  function onHintToggle(index: number, isOpen: boolean) {
    if (isOpen && !opened.includes(index)) revealHint(challengeId, index);
  }

  return (
    <div className="space-y-8">
      {/* Student identity */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold">
          <UserRound className="h-6 w-6" />
          Your Student ID
        </h2>
        {hasId ? (
          <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
            <p className="text-muted-foreground">
              Working as <strong className="text-foreground">{studentName || 'student'}</strong> (ID{' '}
              <code className="rounded bg-muted px-1">{studentId}</code>), assigned variant{' '}
              <code className="rounded bg-muted px-1">{variant?.id}</code>. Your files and flag are unique to this ID.
            </p>
            <button
              type="button"
              onClick={() => {
                setIdInput(studentId);
                setNameInput(studentName);
                setEditingId(true);
              }}
              className="rounded-lg border border-input px-3 py-2 font-medium hover:bg-accent"
            >
              Change ID
            </button>
          </div>
        ) : (
          <form onSubmit={saveId} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Name"
              className="rounded-lg border border-input bg-background px-4 py-3 text-sm"
            />
            <input
              value={idInput}
              onChange={(e) => setIdInput(e.target.value)}
              placeholder="Official student ID (required)"
              required
              className="rounded-lg border border-input bg-background px-4 py-3 font-mono text-sm"
            />
            <button type="submit" className="rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground">
              Save
            </button>
            <p className="text-xs text-muted-foreground sm:col-span-3">
              Use your official student ID. Your instructor grades the flags you submit using this ID, so files
              downloaded under a different ID will produce a flag that does not count for you.
            </p>
          </form>
        )}
      </div>

      {/* Downloads for the assigned variant */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold">
          <Download className="h-6 w-6" />
          Challenge Files
        </h2>
        {!variant ? (
          <p className="text-sm text-muted-foreground">Enter your student ID to get your files.</p>
        ) : files.length === 0 ? (
          <p className="text-sm text-muted-foreground">This challenge has no downloadable files.</p>
        ) : (
          <div className="space-y-3">
            {files.map((file) => (
              <a
                key={file}
                href={`${basePath}/files/${slug}/${variant.id}/${file}`}
                download
                className="flex items-center justify-between rounded-lg border border-border bg-background p-4 transition-all hover:border-primary/50 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">{file}</p>
                    <p className="text-xs text-muted-foreground">Variant {variant.id}</p>
                  </div>
                </div>
                <Download className="h-4 w-4 text-muted-foreground" />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Hints */}
      {hints.length > 0 && (
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6">
          <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold">
            <Eye className="h-6 w-6" />
            Hints
          </h2>
          <div className="space-y-3">
            {hints.map((hint, index) => (
              <details
                key={index}
                className="group rounded-lg border border-border bg-background"
                onToggle={(e) => onHintToggle(index, (e.currentTarget as HTMLDetailsElement).open)}
              >
                <summary className="cursor-pointer p-4 font-medium transition-colors hover:bg-accent">
                  <span className="select-none">
                    Hint {index + 1} {opened.includes(index) ? '(opened)' : '(click to reveal)'}
                  </span>
                </summary>
                <div className="border-t border-border p-4 text-sm text-muted-foreground">{hint}</div>
              </details>
            ))}
          </div>
        </div>
      )}

      {/* Flag submission */}
      <div className="rounded-2xl border border-green-500/20 bg-green-500/5 p-6">
        <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold">
          <Flag className="h-6 w-6" />
          Submit Flag
          {solved && <CheckCircle2 className="h-6 w-6 text-green-500" aria-label="Solved" />}
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Found the flag? Check it here for <strong>{points} points</strong>. For a graded assignment, also submit it
          to your instructor as directed.
        </p>
        <form onSubmit={submitFlag} className="space-y-4">
          <input
            type="text"
            value={flagInput}
            onChange={(e) => setFlagInput(e.target.value)}
            disabled={!hasId}
            placeholder={hasId ? 'ung{your_flag_here}' : 'Enter your student ID first'}
            className="w-full rounded-lg border border-input bg-background px-4 py-3 font-mono text-sm transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!hasId || checking || flagInput.trim() === ''}
            className="w-full rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-50"
          >
            {checking ? 'Checking...' : 'Submit Flag'}
          </button>
        </form>
        {result && (
          <p
            role="status"
            className={`mt-4 rounded-lg p-3 text-sm ${result.ok ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-600'}`}
          >
            {result.message}
          </p>
        )}
      </div>
    </div>
  );
}
