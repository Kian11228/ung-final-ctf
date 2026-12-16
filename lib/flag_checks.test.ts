// Automated checks for lib/flag.ts (multi-variant flag assignment and validation).
// Place this file in lib/ and run:  npx vitest run lib/flag_checks.test.ts
import { describe, it, expect } from 'vitest';
import { createHash } from 'crypto';
import {
  getAssignedVariantIndex,
  verifyFlag,
  clientVerifyFlag,
} from './flag';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

// Reference 32-bit FNV-1a, used to confirm the assignment function
function fnv1a(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SALT = 'test_salt';
const FLAGS = ['ung{alpha_1}', 'ung{bravo_2}', 'ung{charlie_3}', 'ung{delta_4}'];
const VARIANTS = FLAGS.map((f, i) => ({ id: `v${i}`, sha256: sha(SALT + f) }));
const FORMAT = /^ung\{.*\}$/;

describe('variant assignment', () => {
  it('matches published FNV-1a test values', () => {
    expect(fnv1a('a').toString(16)).toBe('e40c292c');
    expect(fnv1a('foobar').toString(16)).toBe('bf9cf968');
    expect(getAssignedVariantIndex('S1', 'C1', 7)).toBe(fnv1a('S1:C1') % 7);
  });

  it('is deterministic', () => {
    const first = getAssignedVariantIndex('900123456', 'weak-crypto', 5);
    for (let i = 0; i < 50; i += 1) {
      expect(getAssignedVariantIndex('900123456', 'weak-crypto', 5)).toBe(first);
    }
  });

  it('gives a pair-collision rate close to 1/k', () => {
    for (const k of [2, 4, 8, 16, 100]) {
      const N = 20000;
      const asg: number[] = [];
      for (let s = 0; s < N; s += 1) {
        asg.push(getAssignedVariantIndex(String(900000000 + s * 7), 'network-breach', k));
      }
      let same = 0;
      let pairs = 0;
      for (let i = 0; i < 4000; i += 1) {
        for (let j = i + 1; j < i + 50 && j < N; j += 1) {
          pairs += 1;
          if (asg[i] === asg[j]) same += 1;
        }
      }
      const rate = same / pairs;
      console.log(`k=${k}: pair-collision rate = ${rate.toFixed(3)} (1/k = ${(1 / k).toFixed(3)})`);
      expect(Math.abs(rate - 1 / k)).toBeLessThan(0.02);
    }
  });
});

describe('flag validation', () => {
  it('Node.js check accepts own variant and rejects every other variant (2,000 IDs)', () => {
    for (let s = 0; s < 2000; s += 1) {
      const id = String(900000000 + s);
      const idx = getAssignedVariantIndex(id, 'chal', VARIANTS.length);
      expect(verifyFlag(SALT, FLAGS[idx], id, 'chal', VARIANTS)).toBe(true);
      for (let o = 0; o < FLAGS.length; o += 1) {
        if (o !== idx) expect(verifyFlag(SALT, FLAGS[o], id, 'chal', VARIANTS)).toBe(false);
      }
    }
  });

  it('browser check agrees with the Node.js check and enforces the format', async () => {
    const id = '900000042';
    const idx = getAssignedVariantIndex(id, 'chal', VARIANTS.length);
    const own = await clientVerifyFlag(FLAGS[idx], SALT, id, 'chal', VARIANTS, FORMAT);
    const other = await clientVerifyFlag(FLAGS[(idx + 1) % 4], SALT, id, 'chal', VARIANTS, FORMAT);
    const bad = await clientVerifyFlag('flag{x}', SALT, id, 'chal', VARIANTS, FORMAT);
    expect(own).toEqual({ valid: true, variantId: `v${idx}` });
    expect(other.valid).toBe(false);
    expect(other.error).toBe('Incorrect flag');
    expect(bad).toEqual({ valid: false, error: 'Invalid flag format' });
  });
});
