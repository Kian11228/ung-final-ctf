'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCTFStore } from '@/lib/store';
import { ProgressTracker } from '@/components/progress-tracker';

interface ChallengeSummary {
  id: string;
  slug: string;
  title: string;
  points: number;
}

export function ScoreboardView({ challenges }: { challenges: ChallengeSummary[] }) {
  const { solves, hintsRevealed, studentId, studentName } = useCTFStore();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  if (!hydrated) return null;

  const solvedIds = new Set(solves.map((s) => s.challengeId));
  const total = challenges.reduce((sum, c) => sum + c.points, 0);

  return (
    <div className="space-y-8">
      <p className="text-muted-foreground">
        {studentId
          ? `Progress for ${studentName || 'student'} (ID ${studentId}) on this device.`
          : 'Enter your student ID on any challenge page to start.'}{' '}
        This page shows progress saved in this browser only; it is not your grade.
      </p>
      <ProgressTracker />
      <div className="overflow-hidden rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="p-3">Challenge</th>
              <th className="p-3">Points</th>
              <th className="p-3">Hints opened</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {challenges.map((c) => (
              <tr key={c.id} className="border-t border-border">
                <td className="p-3">
                  <Link href={`/challenges/${c.slug}`} className="hover:text-primary">
                    {c.title}
                  </Link>
                </td>
                <td className="p-3">{c.points}</td>
                <td className="p-3">{(hintsRevealed[c.id] ?? []).length}</td>
                <td className="p-3">{solvedIds.has(c.id) ? 'Solved' : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted-foreground">
        {solvedIds.size} of {challenges.length} solved · {total.toLocaleString()} points available
      </p>
    </div>
  );
}
