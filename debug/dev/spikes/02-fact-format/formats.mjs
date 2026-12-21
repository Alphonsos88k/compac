// Three ways to show the same facts to a model.
import { facts, scenes } from './facts.mjs';

const byDate = (a, b) => a.date.localeCompare(b.date);
const everyone = (f) => f.knows ?? null;
const knownBy = (f) => (everyone(f) ? ` (known by: ${f.knows.join(', ') || 'nobody present'})` : '');
const cause = (f) => (f.because ? ` (because of ${f.because.join(', ')})` : '');
const byId = Object.fromEntries(facts.map((f) => [f.id, f]));

/** A: dated notes, the way a timeline or lorebook is usually written. */
export function datedNotes() {
    return facts.toSorted(byDate).map((f) => `- [${f.id}] ${f.date}: ${f.text}${cause(f)}${knownBy(f)}${f.replacedBy ? ` (history was changed; ${f.replacedBy} happens instead)` : ''}`).join('\n');
}

/** B: the same notes plus both time tags. The model has to work out what applies. */
export function twoTimeTags() {
    const steps = (f) => Object.entries(f.steps).map(([who, n]) => `${who} step ${n}`).join(', ') || 'no main character present';
    const lines = facts.toSorted(byDate).map((f) => `- [${f.id}] ${f.date} | ${steps(f)} | ${f.text}${cause(f)}${knownBy(f)}${f.replacedBy ? ` (history was changed; ${f.replacedBy} happens instead)` : ''}`);
    return `Each fact has a world date and the step at which each person lived it. Steps are the order of a person's own life. A person has only experienced facts with a step at or below their current step, whatever the date says.\n${lines.join('\n')}`;
}

const livedBy = (who, step) => facts.filter((f) => f.steps[who] !== undefined && f.steps[who] <= step);
const stillTrue = (f, who, step) => !f.endedBy || !(byId[f.endedBy].steps[who] <= step);

/** Follows cause links so the reason travels with the fact, without exposing who must not know it. */
function reasons(f, seen = new Set()) {
    return (f.because ?? []).flatMap((id) => (seen.has(id) ? [] : [byId[id], ...reasons(byId[id], seen.add(id))]));
}

const because = (f) => (f.because ? ` Because: ${f.because.map((id) => byId[id].text).join(' ')}` : '');

function personView(who, step) {
    const lived = livedBy(who, step).toSorted((a, b) => a.steps[who] - b.steps[who]);
    const states = lived.filter((f) => f.state === who && stillTrue(f, who, step));
    const past = lived.filter((f) => !states.includes(f));
    const line = (f) => `- ${f.date}: ${f.text}${f.state === who ? ' (no longer true)' : ''}${because(f)}`;
    return [
        ...(states.length ? [`${who} right now:`, ...states.map((f) => `- ${f.text} Since ${f.date}.${because(f)}`)] : []),
        `${who} has lived through, in this order:`,
        ...past.map(line),
        '',
    ];
}

const READING_RULE = 'Everything listed under a person is already in their past, in the order they lived it, whatever the date says. "Right now" is true in the current scene. If something is not listed under a person, it has not happened to them.';

/** C: code works out what holds in this scene. The model gets the answer, not the puzzle. */
export function resolvedByCode(sceneId, { rule = false } = {}) {
    const scene = scenes[sceneId];
    const people = Object.entries(scene.present);
    const personal = new Set(people.flatMap(([who, step]) => livedBy(who, step)));
    const causes = [...personal].flatMap((f) => reasons(f)).filter((f) => !personal.has(f));
    const world = facts.filter((f) => !Object.keys(f.steps).length && !f.replacedBy && f.date <= scene.date);
    const background = [...new Set([...world, ...causes])].toSorted(byDate);
    // Only facts explicitly marked with who knows them. "Was not there" does not mean "does not know".
    const secrets = [...new Set([...personal, ...causes])]
        .filter((f) => f.knows)
        .map((f) => [people.map(([who]) => who).filter((who) => !f.knows.includes(who)), f])
        .filter(([who]) => who.length);
    return [
        ...(rule ? [READING_RULE, ''] : []),
        ...people.flatMap(([who, step]) => personView(who, step)),
        ...(background.length ? ['Background:', ...background.map((f) => `- ${f.date}: ${f.text}${because(f)}`), ''] : []),
        ...(secrets.length ? ['Secrets to keep:', ...secrets.map(([who, f]) => `- ${who.join(', ')} does not know: ${f.text}`)] : []),
    ].join('\n').trim();
}

export const formats = {
    'A dated notes': () => datedNotes(),
    'B two time tags': () => twoTimeTags(),
    'C resolved by code': (sceneId) => resolvedByCode(sceneId),
    'D resolved, with reading rule': (sceneId) => resolvedByCode(sceneId, { rule: true }),
};
