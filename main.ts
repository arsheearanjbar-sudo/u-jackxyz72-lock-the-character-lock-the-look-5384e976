// Lock the Character, Lock the Look — entry writer.
//
// Design choices, in my own words:
// The whole entry is one dense, numbered formula, so I keep it as a single
// immutable string constant rather than assembling it from pieces at runtime.
// That makes the exact wording auditable at a glance and impossible to
// accidentally reflow. Before writing anything, the program checks the
// formula against the contest constraints that matter here: it must be
// between 1 and 1000 code points long (counted with the spread operator so
// multi-byte characters like ¾, ≤ and → count as one each, matching how a
// reader counts them) and it must contain real content, not just whitespace.
// Failing either check throws immediately instead of emitting a bad entry.
//
// The output location comes from MAKEFUN_OUTPUT_DIR with "/output" as the
// fallback, so the same file runs unchanged in the grader sandbox and in a
// local test with a temporary directory. The directory is created
// recursively because the grader may hand us a path that does not exist yet.
// After writing entry.txt, the program reads it back and compares it
// byte-for-byte with the constant; a silent encoding or truncation problem
// would otherwise only surface after submission. Finally it logs where the
// file went and how many characters it holds, which is the one line a human
// needs to confirm a run did what it claimed.
//
// The formula itself is organised as a lock, not a description: a reference
// sheet and LoRA recipe fix identity, fixed seed and adapter weights fix
// continuity, a single voice profile with explicit sound levels fixes audio,
// quality defaults remove per-shot decisions, a fill-in shot template leaves
// only the bracketed slots free to change, and a short drift-fix list maps
// each common failure to its remedy. Density is deliberate: every number in
// the formula (seed, weights, decibel levels, frame rates, export settings)
// is a decision made once here so it is never re-decided, and therefore
// never drifts, between shots.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FORMULA = `LOCK LOOK: only [SLOTS] change
1 Character: [NAME] verbatim every shot, no pronoun. Reference sheet front/side/back/¾, 6 expressions/4 poses; anchors face, hair, outfit+hex, mark; never redesign. LoRA ai-toolkit: 60 crops 1024px, caption [NAME]+anchors, rank16, 1500 steps, lr1e-4.
2 Keep: Wan2.2 image-to-video, seed42 fixed, IP-Adapter FaceID .8 + LoRA .8; outfit/prop/background, 35mm eye-level, 3-point 5600K; last=next first frame, match-cut.
3 Voice: one profile, 140wpm; ≤12 words/.3s pause. LatentSync: M/B/P shut, O/U round, A open. Ambience -24dB, music -12dB, SFX on action.
4 Quality: Real-ESRGAN 720→1080, RIFE 24/30fps, denoise/deflicker; export H.264 CRF16 sRGB -14LUFS.
5 Shot: [NAME+anchors] [action/expression] [camera] [place/light] [style] [tech seed42/FaceID.8/LoRA.8]. Negative: new face/hair/outfit/age, extra limbs/text/watermark.
6 Fix: face drifts→raise FaceID/reference weight; hands break→simpler pose/crop; flicker→deflicker/reuse frame; voice shifts→re-lock profile.`;

const charCount = [...FORMULA].length;

if (charCount < 1 || charCount > 1000) {
  throw new Error(
    `FORMULA must be 1..1000 code points, got ${charCount}`,
  );
}

if (FORMULA.trim().length === 0) {
  throw new Error("FORMULA must not be whitespace-only");
}

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });

const entryPath = join(outputDir, "entry.txt");
writeFileSync(entryPath, FORMULA, "utf8");

const readBack = readFileSync(entryPath, "utf8");
if (readBack !== FORMULA) {
  throw new Error(
    `entry.txt read-back mismatch: wrote ${charCount} chars, read ${[...readBack].length}`,
  );
}

console.log(`Wrote ${entryPath} (${charCount} chars)`);
