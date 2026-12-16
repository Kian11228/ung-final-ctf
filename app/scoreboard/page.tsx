import { getAllChallenges } from '@/lib/content';
import { ScoreboardView } from '@/components/scoreboard-view';

export default function ScoreboardPage() {
  const challenges = getAllChallenges().map((c) => ({
    id: c.frontmatter.id,
    slug: c.slug,
    title: c.frontmatter.title,
    points: c.frontmatter.points,
  }));
  return (
    <div className="container mx-auto max-w-5xl px-4 py-12">
      <h1 className="mb-4 text-4xl font-bold">Scoreboard</h1>
      <ScoreboardView challenges={challenges} />
    </div>
  );
}
