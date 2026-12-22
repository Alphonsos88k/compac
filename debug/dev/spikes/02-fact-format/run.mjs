// Usage: node debug/dev/spikes/02-fact-format/run.mjs <model> <repeats> <empty work folder>
// Asks the questions blind through the Claude CLI: no tools, no project files, no saved session.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { formats } from './formats.mjs';
import { scenes } from './facts.mjs';
import { buildPrompt, system } from './quiz.mjs';

const [model, repeats, workDir] = process.argv.slice(2);
fs.mkdirSync(workDir, { recursive: true });
function ask(prompt) {
    return new Promise((resolve, reject) => {
        const child = spawn('claude', ['-p', '--model', model, '--restricted', '--strict-mcp-config', '--no-session-persistence', '--tools', '', '--output-format', 'json', '--system-prompt', system], { cwd: workDir, shell: false });
        let out = '';
        let err = '';
        child.stdout.on('data', (d) => (out += d));
        child.stderr.on('data', (d) => (err += d));
        child.on('error', reject);
        child.on('close', (code) => (code ? reject(new Error(err || out)) : resolve(JSON.parse(out))));
        child.stdin.end(prompt);
    });
}

const jobs = [];
for (let r = 0; r < Number(repeats); r++) for (const f of Object.keys(formats)) for (const s of Object.keys(scenes)) jobs.push({ r, f, s, seed: 1000 + r * 97 + s.length * 13 });

const tally = {};
const misses = [];
async function worker() {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { prompt, key, asked } = buildPrompt(job.f, job.s, job.seed);
        const reply = await ask(prompt);
        const answers = Object.fromEntries([...String(reply.result).matchAll(/(\d+)\s*[:.)]\s*\**([A-D])/g)].map((m) => [m[1], m[2]]));
        const row = (tally[job.f] ??= { right: 0, total: 0 });
        key.forEach((letter, i) => {
            row.total++;
            if (answers[i + 1] === letter) row.right++;
            else misses.push(`${job.f} | ${job.s} | ${asked[i].q} | said ${answers[i + 1] ?? 'nothing'}: ${prompt.split(`${i + 1}. ${asked[i].q}`)[1]?.split('\n').find((l) => l.trim().startsWith(`${answers[i + 1]})`))?.trim() ?? '-'}`);
        });
    }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(`MODEL ${model}, ${repeats} runs`);
for (const f of Object.keys(formats)) console.log(`${f}: ${tally[f].right}/${tally[f].total}`);
const counts = {};
for (const m of misses) counts[m] = (counts[m] ?? 0) + 1;
for (const [m, n] of Object.entries(counts).toSorted()) console.log(`  x${n} ${m}`);
