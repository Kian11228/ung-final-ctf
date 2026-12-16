# Operation North Guard

Operation North Guard is a Capture-the-Flag (CTF) platform built for the CYBR 4950 Cybersecurity Capstone course at the University of North Georgia (UNG). It is designed for **graded** use: every challenge has 100 flag variants, each student is assigned one variant per challenge from their student ID, and a flag copied from a classmate is accepted only if both students happen to share a variant (about 1% of pairs).

## How it works

- **Deterministic assignment.** A student's variant is `FNV-1a("studentId:challengeId") mod k` (`lib/flag.ts`). No server or assignment table is needed; the instructor can recompute any assignment.
- **Per-variant files.** Each variant has its own artifact containing its own flag, served from `public/files/<challenge>/<variant>/`. The challenge page offers a student only the files for their variant.
- **Hashed flags.** Challenge front matter stores a per-challenge salt and the SHA-256 of `salt + flag` for every variant. No plaintext flags are in the repository.
- **Browser feedback, instructor grading.** The site checks a flag in the browser (Web Crypto API) for instant feedback and keeps progress in `localStorage`. Because a student can edit `localStorage`, grades come from the instructor-side check below, never from the browser.

## Challenges

| Challenge | Domain | Difficulty | Points | Student file |
|---|---|---|---|---|
| Corporate Network Breach Investigation | Network forensics | Easy | 150 | `capture.pcap` |
| Weak RSA Implementation | Cryptography | Medium | 250 | `rsa_challenge.txt` |
| Insider Threat Disk Analysis | Host forensics | Medium | 275 | `triage_collection.zip` |
| Healthcare Portal SQL Injection | Web security (log analysis) | Medium | 200 | `portal_logs.zip` |
| APT Malware Reverse Engineering | Reverse engineering | Hard | 400 | `beacon.bin` (benign Linux ELF) |
| AWS S3 Misconfiguration Audit | Cloud security | Medium | 225 | `s3_incident.zip` |
| Linux Privilege Escalation | Privilege escalation (auditd forensics) | Hard | 450 | `incident_bundle.zip` |
| NIST Cybersecurity Framework Assessment | GRC | Medium | 300 | `assessment_package.zip` |

All challenge files are static, so the whole site can be hosted on GitHub Pages.

## Development

```bash
npm ci
npm run dev        # local development
npm run build      # static export to out/
npm test           # flag-module and challenge-library tests
```

## Grading

Have students submit their flags through the LMS, export a CSV with the header `student_id,challenge_id,flag`, and run:

```bash
npm run grade -- submissions.csv results.csv
```

Each flag is checked against the variant assigned to the student's **official** ID. A flag that is valid only for a different variant is marked `REVIEW`, which usually means it was copied.

## Rotating flags

The variants are produced by a challenge generator that is kept **outside** this public repository, together with the answer key, because it would reveal where each flag is hidden. Rerunning it (for example, each semester) replaces every flag, salt, hash and challenge file. Never commit plaintext flags: a repository's history stays readable after a file is changed.

## Security notes

- Salts and hashes are public by design, so flags include a 64-bit random component to resist offline guessing.
- If a challenge's answer can be chosen from a few visible candidates, a student could test the candidates offline against their variant's hash.
- `beacon.bin` is a course-built sample: it decodes its configuration in memory, prints a checksum and exits. It makes no network connections.

## Research paper

This repository accompanies the paper on Operation North Guard's multi-variant flag framework (ISCAP 2026; ISEDJ submission in preparation).

## Authors

Kian Esmaeili, University of North Georgia

## License

MIT License (see `LICENSE`).
