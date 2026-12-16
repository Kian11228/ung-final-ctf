/*
 * Instructor-side grading for Operation North Guard.
 *
 * Students submit flags through the course LMS. Export them as a CSV with the header
 *   student_id,challenge_id,flag
 * and run, from the repository root:
 *   npx tsx scripts/grade.ts submissions.csv [results.csv]
 *
 * Each flag is checked with the same Node.js verification the platform uses, against the
 * variant assigned to the student's official ID. A flag that is correct for a DIFFERENT
 * variant is reported separately: it usually means the flag was copied from a classmate.
 * No plaintext flags are needed; only the salted hashes in the challenge files.
 */
import fs from 'fs';
import { getAllChallenges } from '../lib/content';
import { verifyFlag, hashFlag, getAssignedVariant } from '../lib/flag';

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells: string[] = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (quoted && ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') quoted = !quoted;
      else if (ch === ',' && !quoted) { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    rows.push(cells.map((c) => c.trim()));
  }
  return rows;
}

const [inputPath, outputPath = 'grading-results.csv'] = process.argv.slice(2);
if (!inputPath) {
  console.error('Usage: npx tsx scripts/grade.ts submissions.csv [results.csv]');
  process.exit(1);
}

const challenges = new Map(getAllChallenges().map((c) => [c.frontmatter.id, c.frontmatter]));
const [header, ...rows] = parseCsv(fs.readFileSync(inputPath, 'utf8'));
const col = (name: string) => header.map((h) => h.toLowerCase()).indexOf(name);
const [iStudent, iChallenge, iFlag] = [col('student_id'), col('challenge_id'), col('flag')];
if (iStudent < 0 || iChallenge < 0 || iFlag < 0) {
  console.error('The CSV header must contain student_id, challenge_id and flag.');
  process.exit(1);
}

const out = [['student_id', 'challenge_id', 'assigned_variant', 'result', 'points'].join(',')];
const totals = new Map<string, Map<string, number>>();
let flagged = 0;

for (const row of rows) {
  const studentId = row[iStudent];
  const challengeId = row[iChallenge];
  const flag = row[iFlag];
  const fm = challenges.get(challengeId);
  if (!fm) {
    out.push([studentId, challengeId, '', 'unknown challenge', '0'].join(','));
    continue;
  }
  const { salt, variants } = fm.flag;
  const assigned = getAssignedVariant(studentId, challengeId, variants);
  let result = 'incorrect';
  let points = 0;
  if (verifyFlag(salt, flag, studentId, challengeId, variants)) {
    result = 'correct';
    points = fm.points;
  } else {
    const h = hashFlag(salt, flag);
    const other = variants.find((v) => v.sha256 === h);
    if (other) {
      result = `REVIEW: valid only for variant ${other.id}`;
      flagged += 1;
    }
  }
  const perStudent = totals.get(studentId) ?? new Map<string, number>();
  perStudent.set(challengeId, Math.max(perStudent.get(challengeId) ?? 0, points));
  totals.set(studentId, perStudent);
  out.push([studentId, challengeId, assigned.id, result, String(points)].map((v) => `"${v.replace(/"/g, '""')}"`).join(','));
}

fs.writeFileSync(outputPath, out.join('\n') + '\n');
console.log(`Checked ${rows.length} submissions; wrote ${outputPath}.`);
if (flagged) console.log(`${flagged} submission(s) are valid only for another student's variant (see REVIEW rows).`);
console.log('\nTotal points per student (best submission per challenge):');
for (const [student, perChallenge] of [...totals].sort()) {
  const sum = [...perChallenge.values()].reduce((a, b) => a + b, 0);
  console.log(`  ${student}: ${sum}`);
}
