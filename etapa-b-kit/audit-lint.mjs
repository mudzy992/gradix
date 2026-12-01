#!/usr/bin/env node
// audit-lint: mehanička provjera pravila Audit moda (v. RULES.md). Bez zavisnosti, Node 18+.
// Upotreba:  node v2/docs/audit-program/tools/audit-lint.mjs --staged   (pre-commit)
//            node v2/docs/audit-program/tools/audit-lint.mjs --all      (izvještaj o cijelom folderu)
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname, resolve, relative } from 'node:path';

const sh = (c, cwd) => execSync(c, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
let ROOT;
try { ROOT = sh('git rev-parse --show-toplevel', process.cwd()); } catch { ROOT = process.cwd(); }
const AP = 'v2/docs/audit-program';
const mode = process.argv.includes('--staged') ? 'staged' : 'all';

const LIM = { doc: 14000, matrix: 24000, addendum: 40000, state: 3000, rules: 8000, inv: 5000, other: 30000, line: 500, cell: 300, stateLine: 160, stateLines: 40, decLine: 300 };
const TIP = new Set(['PRELAZ', 'DOZVOLA', 'UNOS', 'VEZA']);
const SLOJ = new Set(['UI', 'API', 'DB', 'UI+API', 'API+DB', 'UI+API+DB', 'UI+DB']);
const STAT = new Set(['COVERED', 'NOT_IMPLEMENTED', 'N/A']);
const COLS = ['ID', 'Tip', 'Entitet/akcija', 'Rola', 'Stanje', 'Očekivano', 'Kod greške', 'Sloj', 'Test', 'Status'];
const ALLOW = [/^v2\/docs\/audit-program\//, /^AGENTS\.md$/, /^v2\/AGENTS\.md$/, /^\.githooks\//, /^v2\/docs\/archive-rules\//, /^GRADIX-AGENT-PROMPT\.md$/];

const IMPL_ALLOW = [/^v2\/apps\/web\//, /^v2\/packages\//];
const IMPL_DENY = [/^v2\/apps\/mobile\//, /^v2\/docs\/specs\//, /^v1\//, /(^|\/)\.env(\.|$)/];
const errs = [];
const err = (f, m) => errs.push(`${f}: ${m}`);

function walk(d) {
  const out = [];
  if (!existsSync(d)) return out;
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) { if (n !== 'tools') out.push(...walk(p)); } else if (n.endsWith('.md')) out.push(p);
  }
  return out;
}

function checkFile(abs) {
  const rel = relative(ROOT, abs).split('\\').join('/');
  const buf = readFileSync(abs);
  let t;
  try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return err(rel, 'nije validan UTF-8'); }
  if (t.includes('\r')) err(rel, 'CRLF umjesto LF');
  const lines = t.split('\n');
  const base = rel.split('/').pop();
  const inModule = /\/audit-program\/\d{2}-[^/]+\/[^/]+\.md$/.test(rel);
  const size = buf.length;

  lines.forEach((l, i) => {
    const n = i + 1;
    if (/[ \t]+$/.test(l)) err(rel, `linija ${n}: razmak na kraju`);
    if (/^(<{7}|>{7})( |$)/.test(l)) err(rel, `linija ${n}: conflict marker`);
    if (l.length > (/^\|/.test(l) ? 1200 : LIM.line)) err(rel, `linija ${n}: ${l.length} znakova (max ${/^\|/.test(l) ? 1200 : LIM.line}); razbij`);
    for (const m of l.matchAll(/\]\(([^)\s]+)\)/g)) {
      const href = m[1].split('#')[0];
      if (!href || /^(https?:|mailto:)/.test(href)) continue;
      if (!existsSync(resolve(dirname(abs), href))) err(rel, `linija ${n}: link ne postoji: ${href}`);
    }
  });

  if (base === 'STATE.md') {
    if (size > LIM.state) err(rel, `${size} B (max ${LIM.state})`);
    if (lines.filter(Boolean).length > LIM.stateLines) err(rel, `više od ${LIM.stateLines} linija`);
    lines.forEach((l, i) => l.length > LIM.stateLine && err(rel, `linija ${i + 1}: ${l.length} znakova (max ${LIM.stateLine})`));
    for (const h of ['Završeno', 'U radu', 'Sljedeće', 'Pitanja za vlasnika']) if (!new RegExp(`^## ${h}`, 'm').test(t)) err(rel, `fali sekcija "## ${h}"`);
  } else if (base === 'ODLUKE.md') {
    lines.forEach((l, i) => {
      if (!l.trim() || l.startsWith('#')) return;
      if (!/^D-\d{3} \| \d{4}-\d{2}-\d{2} \| (M\d{2}|G|X) \| .+/.test(l)) err(rel, `linija ${i + 1}: format "D-001 | 2026-11-27 | M03 | odluka"`);
      if (l.length > LIM.decLine) err(rel, `linija ${i + 1}: ${l.length} znakova (max ${LIM.decLine})`);
    });
  } else if (inModule) {
    const lim = /04-MATRICA\.md$/.test(rel) ? LIM.matrix : /DODATAK/.test(base) ? LIM.addendum : LIM.doc;
    if (size > lim) err(rel, `${size} B (max ${lim}); višak u 01-AUDIT-DODATAK.md ili skrati`);
    if (/04-MATRICA\.md$/.test(rel)) checkMatrix(rel, lines);
  } else if (base === 'RULES.md') { if (size > LIM.rules) err(rel, `${size} B (max ${LIM.rules})`); }
  else if (base === 'INVARIJANTE.md') { if (size > LIM.inv) err(rel, `${size} B (max ${LIM.inv})`); }
  else if (size > LIM.other) err(rel, `${size} B (max ${LIM.other})`);
}

function checkMatrix(rel, lines) {
  const rows = lines.filter((l) => l.startsWith('|') && !/^\|[\s:|-]+\|?$/.test(l));
  if (!rows.length) return err(rel, 'nema tabele');
  const cells = (l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  const head = cells(rows[0]);
  if (COLS.some((c, i) => head[i] !== c)) return err(rel, `zaglavlje mora biti: | ${COLS.join(' | ')} |`);
  const ids = new Set(); const tips = new Set();
  rows.slice(1).forEach((l, i) => {
    const c = cells(l); const at = `red ${i + 1}`;
    if (c.length !== COLS.length) return err(rel, `${at}: ${c.length} kolona (treba ${COLS.length})`);
    const [id, tip, , , , , kod, sloj, test, st] = c;
    if (!/^M\d{2}-\d{3}$/.test(id)) err(rel, `${at}: ID "${id}" nije oblika M03-001`);
    if (ids.has(id)) err(rel, `${at}: dupli ID ${id}`); ids.add(id);
    if (!TIP.has(tip)) err(rel, `${at} (${id}): Tip mora biti ${[...TIP].join('|')}`); tips.add(tip);
    if (!SLOJ.has(sloj)) err(rel, `${at} (${id}): Sloj mora biti ${[...SLOJ].join('|')}`);
    if (!STAT.has(st)) err(rel, `${at} (${id}): Status mora biti ${[...STAT].join('|')}`);
    c.forEach((x, k) => x.length > LIM.cell && err(rel, `${at} (${id}): ćelija "${COLS[k]}" ${x.length} znakova (max ${LIM.cell})`));
    if (tip === 'UNOS' && (!kod || kod === '-')) err(rel, `${at} (${id}): UNOS traži kod greške`);
    if (tip === 'UNOS' && sloj === 'UI') err(rel, `${at} (${id}): greška sprečena samo u UI nije sprečena (dodaj API ili DB)`);
    if (st === 'COVERED') {
      const p = test.split(/[#:\s]/)[0];
      if (!p || p === '-') err(rel, `${at} (${id}): COVERED bez testa`);
      else if (!existsSync(join(ROOT, 'v2', p)) && !existsSync(join(ROOT, p))) err(rel, `${at} (${id}): test ne postoji: ${p}`);
    }
  });
  for (const t of ['DOZVOLA', 'UNOS']) if (!tips.has(t)) err(rel, `matrica nema nijedan red tipa ${t}`);
}

let files;
if (mode === 'staged') {
  const changed = sh('git diff --cached --name-only --no-renames', ROOT).split('\n').filter(Boolean);
  // MODE.txt: odsutan = Audit mod (kod se ne mijenja); "IMPL M06" = Etapa B za taj modul, uz vlasničku odluku u ODLUKE.md.
  let impl = null;
  const mp = join(ROOT, AP, 'MODE.txt');
  if (existsSync(mp)) {
    const m = readFileSync(mp, 'utf8').trim().match(/^IMPL (M(\d{2}))$/);
    if (m) {
      const odl = existsSync(join(ROOT, AP, 'ODLUKE.md')) ? readFileSync(join(ROOT, AP, 'ODLUKE.md'), 'utf8') : '';
      const n = parseInt(m[2], 10);
      if (new RegExp(`\\| ${m[1]} \\|.*KREĆEMO U KODIRANJE: ${n}\\b`).test(odl)) impl = m[1];
      else err('MODE.txt', `IMPL ${m[1]} traži u ODLUKE.md red "| ${m[1]} | ... KREĆEMO U KODIRANJE: ${n}"`);
    } else err('MODE.txt', 'nepoznat sadržaj (očekuje se prazno/odsutno ili "IMPL M06")');
  }
  for (const f of changed) {
    if (ALLOW.some((r) => r.test(f))) continue;
    if (impl && IMPL_ALLOW.some((r) => r.test(f)) && !IMPL_DENY.some((r) => r.test(f))) continue;
    err(f, impl ? `izvan dozvoljenih putanja Etape B (${impl}): mobilni, specifikacije, v1 i .env se ne diraju` : 'izvan dozvoljenih putanja Audit moda (kod se ne mijenja)');
  }
  const untracked = sh(`git ls-files --others --exclude-standard -- ${AP}`, ROOT).split('\n').filter(Boolean);
  for (const f of untracked) err(f, 'untracked: git add + commit (ništa ne smije ostati samo na disku)');
  files = changed.filter((f) => f.startsWith(AP + '/') && f.endsWith('.md') && !f.includes('/tools/') && existsSync(join(ROOT, f))).map((f) => join(ROOT, f));
} else files = walk(join(ROOT, AP));

files.forEach(checkFile);
if (!files.length && mode === 'all') { console.error('audit-lint: 0 fajlova, pokreni iz korijena repoa'); process.exit(1); }
if (errs.length) {
  console.error(`audit-lint: ${errs.length} grešaka (${mode}, ${files.length} fajlova)\n` + errs.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}
console.log(`audit-lint: OK (${mode}, ${files.length} fajlova)`);
