// Turns the facts and questions into a prompt plus an answer key.
import { formats } from './formats.mjs';
import { questions, scenes } from './facts.mjs';

export const system = 'You check continuity for a story with time travel. Use only the notes given. Answer every question with one letter. Reply with nothing but lines like "1: B".';

function random(seed) {
    let x = seed;
    return () => ((x = (x * 48271) % 2147483647) / 2147483647);
}

export function buildPrompt(formatName, sceneId, seed) {
    const next = random(seed);
    const asked = questions.filter((q) => q.scene === sceneId);
    const key = [];
    const text = asked.map((item, i) => {
        const options = item.a.map((label, n) => ({ label, right: n === 0, order: next() })).toSorted((a, b) => a.order - b.order);
        key.push('ABCD'[options.findIndex((o) => o.right)]);
        return `${i + 1}. ${item.q}\n${options.map((o, n) => `   ${'ABCD'[n]}) ${o.label}`).join('\n')}`;
    });
    const steps = Object.entries(scenes[sceneId].present).map(([who, n]) => `${who} is at step ${n}`).join(', ');
    const now = `Current scene: ${scenes[sceneId].line}${formatName.startsWith('B') ? ` ${steps}.` : ''}`;
    return { prompt: `NOTES\n${formats[formatName](sceneId)}\n\n${now}\n\nQUESTIONS\n${text.join('\n')}`, key, asked };
}
