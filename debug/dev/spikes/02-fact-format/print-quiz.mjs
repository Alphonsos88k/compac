// Usage: node debug/dev/spikes/02-fact-format/print-quiz.mjs   Writes the winning format as a quiz to paste into any model.
import fs from 'node:fs';
import { buildPrompt, system } from './quiz.mjs';
import { scenes } from './facts.mjs';

const names = Object.keys(scenes);
const built = names.map((scene, i) => buildPrompt('B two time tags', scene, 500 + i * 31));
const parts = built.map((b, i) => `## Quiz ${i + 1}\n\n\`\`\`text\n${system}\n\n${b.prompt}\n\`\`\``);
const answers = built.map((b, i) => `| ${i + 1} | ${b.key.map((letter, n) => `${n + 1}: ${letter}`).join(', ')} |`);
const doc = `# Try the fact format on your own model

Paste each quiz into a new, empty chat with your usual model, without a preset or character. Compare with the answers at the bottom. Made by \`node debug/dev/spikes/02-fact-format/print-quiz.mjs\`.

${parts.join('\n\n')}

## Answers

| Quiz | Right answers |
|---|---|
${answers.join('\n')}
`;
fs.writeFileSync(new URL('./try-it-yourself.md', import.meta.url), doc);
