// Checks that every challenge loads, defines 100 distinct variants, and ships one
// set of files per variant. Run: npx vitest run
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { getAllChallenges } from './content';

const challenges = getAllChallenges();

describe('challenge library', () => {
  it('loads all eight challenges and 2,250 points', () => {
    expect(challenges).toHaveLength(8);
    expect(challenges.reduce((s, c) => s + c.frontmatter.points, 0)).toBe(2250);
  });

  for (const c of challenges) {
    it(`${c.slug}: 100 distinct variants, each with its files`, () => {
      const { variants } = c.frontmatter.flag;
      expect(variants).toHaveLength(100);
      expect(new Set(variants.map((v) => v.id)).size).toBe(100);
      expect(new Set(variants.map((v) => v.sha256)).size).toBe(100);
      expect(c.frontmatter.files.length).toBeGreaterThan(0);
      for (const v of variants) {
        for (const f of c.frontmatter.files) {
          expect(fs.existsSync(path.join(process.cwd(), 'public/files', c.slug, v.id, f))).toBe(true);
        }
      }
    });
  }
});
