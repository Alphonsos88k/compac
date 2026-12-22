// Runs the dispatch script of this system against a pretend SillyTavern folder.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const windows = process.platform === 'win32';

test(`dispatch script on ${process.platform}`, async (t) => {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'compac dispatch '));
    t.after(() => fs.rmSync(work, { recursive: true, force: true }));
    const project = path.join(work, 'project'), st = path.join(work, 'Silly Tavern');
    const target = path.join(st, 'public/scripts/extensions/third-party/compac');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    for (const item of ['manifest.json', 'index.js', 'src', 'scripts']) fs.cpSync(path.join(root, item), path.join(project, item), { recursive: true });
    fs.mkdirSync(path.join(project, 'debug'));
    fs.writeFileSync(path.join(project, 'debug/debug.js'), '');

    const run = (...flags) => (windows
        ? spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(project, 'scripts/dispatch.ps1'), ...flags], { encoding: 'utf8' })
        : spawnSync('bash', [path.join(project, 'scripts/dispatch.sh'), ...flags.map((f) => ({ '-Path': '--path', '-Release': '--release', '-Remove': '--remove' })[f] ?? f)], { encoding: 'utf8' }));
    const succeeds = (...flags) => { const r = run(...flags); assert.equal(r.status, 0, r.stdout + r.stderr); };
    const build = () => fs.readFileSync(path.join(target, 'src/build.js'), 'utf8');

    await t.test('asks for the folder first', () => assert.notEqual(run().status, 0));
    await t.test('debug copy includes the test stories', () => {
        succeeds('-Path', st);
        assert.match(build(), /DEBUG = true/);
        assert.ok(fs.existsSync(path.join(target, 'debug/debug.js')));
    });
    await t.test('release copy leaves them out and remembers the folder', () => {
        succeeds('-Release');
        assert.match(build(), /DEBUG = false/);
        assert.ok(!fs.existsSync(path.join(target, 'debug')));
        assert.ok(fs.existsSync(path.join(target, 'manifest.json')));
    });
    await t.test('remove takes it out', () => { succeeds('-Remove'); assert.ok(!fs.existsSync(target)); });
    await t.test('leaves a folder alone that is not compac', () => {
        fs.mkdirSync(target);
        fs.writeFileSync(path.join(target, 'mine.txt'), 'x');
        assert.notEqual(run().status, 0);
        assert.ok(fs.existsSync(path.join(target, 'mine.txt')));
    });
});
