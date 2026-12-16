import { getChallengeBySlug, getAllChallenges } from '@/lib/content';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { notFound } from 'next/navigation';
import { siteConfig } from '@/site.config';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import { Calendar, User, Award } from 'lucide-react';
import Link from 'next/link';
import { ChallengeWorkspace } from '@/components/challenge-workspace';

export async function generateStaticParams() {
  const challenges = getAllChallenges();
  return challenges.map((challenge) => ({
    slug: challenge.slug,
  }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const challenge = getChallengeBySlug(params.slug);
  if (!challenge) return { title: 'Challenge Not Found' };
  return { title: challenge.frontmatter.title };
}

export default function ChallengePage({ params }: { params: { slug: string } }) {
  const challenge = getChallengeBySlug(params.slug);
  if (!challenge) notFound();

  const { frontmatter, content } = challenge;
  const category = siteConfig.categories.find((c) => c.id === frontmatter.category);

  const difficultyConfig = {
    easy: { bg: 'bg-green-500/10', text: 'text-green-500', border: 'border-green-500/20' },
    medium: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', border: 'border-yellow-500/20' },
    hard: { bg: 'bg-red-500/10', text: 'text-red-500', border: 'border-red-500/20' },
  };

  const diff = difficultyConfig[frontmatter.difficulty];

  return (
    <div className="container mx-auto max-w-5xl px-4 py-12">
      {/* Back button */}
      <Link href="/challenges" className="mb-6 inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        ← Back to Challenges
      </Link>

      {/* Header */}
      <div className="mb-8 space-y-6 rounded-2xl border border-border bg-card p-8">
        <div className="flex flex-wrap items-center gap-2">
          {category && (
            <span className={`rounded-full px-3 py-1 text-xs font-medium text-white ${category.color}`}>
              {category.name}
            </span>
          )}
          <span className={`rounded-full border px-3 py-1 text-xs font-medium ${diff.bg} ${diff.text} ${diff.border}`}>
            {frontmatter.difficulty.charAt(0).toUpperCase() + frontmatter.difficulty.slice(1)}
          </span>
        </div>

        <h1 className="text-4xl font-bold">{frontmatter.title}</h1>

        <div className="flex flex-wrap gap-2">
          {frontmatter.tags.map((tag) => (
            <span key={tag} className="rounded-lg bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              {tag}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <User className="h-4 w-4" />
            <span>{frontmatter.author}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>{new Date(frontmatter.createdAt).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-2 font-semibold text-primary">
            <Award className="h-4 w-4" />
            <span>{frontmatter.points} points</span>
          </div>
        </div>
      </div>

      {/* Challenge Content */}
      <div className="mb-8 rounded-2xl border border-border bg-card p-8">
        <div className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-bold prose-h2:text-2xl prose-h3:text-xl prose-p:text-muted-foreground prose-strong:text-foreground prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-pre:bg-muted">
          <MDXRemote
            source={content}
            options={{
              mdxOptions: {
                remarkPlugins: [remarkGfm],
                rehypePlugins: [rehypeHighlight],
              },
            }}
          />
        </div>
      </div>

      <ChallengeWorkspace
        slug={params.slug}
        challengeId={frontmatter.id}
        points={frontmatter.points}
        salt={frontmatter.flag.salt}
        format={frontmatter.flag.format}
        variants={frontmatter.flag.variants}
        files={frontmatter.files}
        hints={frontmatter.hints ?? []}
      />
    </div>
  );
}