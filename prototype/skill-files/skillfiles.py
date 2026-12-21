"""Skill files: the Files row in the skills details panel and its Files modal.

    from skillfiles import skills
    s = skills(s, sub)   # sub() from apply.py: every patch must match once

Prepends skill-files.html (styles + CQSkillFiles) and gives each skill a
folder of files: the four docs every skill has, plus the scripts, templates,
tests and config some ship, so a skill can hold 4, 13 or 34 files.
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
MODULE = open(os.path.join(HERE, 'skill-files.html'), encoding='utf-8').read()

FILES_JS = r'''
/* A skill is a folder: the four docs above, plus whatever else it ships. Some carry 30 or more. */
const SK_EXTRA = ['scripts/run.py', 'scripts/validate.py', 'scripts/normalize.py', 'scripts/rank.py', 'scripts/dedupe.py', 'scripts/fetch.py', 'scripts/cache.py', 'scripts/retry.py', 'scripts/utils.py', 'scripts/cli.py',
  'templates/answer.md', 'templates/citation.md', 'templates/summary.md', 'templates/error.md', 'templates/table.md',
  'tests/test_run.py', 'tests/test_rank.py', 'tests/test_dedupe.py', 'tests/test_cli.py', 'tests/fixtures.json', 'tests/golden_queries.jsonl',
  'config/schema.json', 'config/defaults.yaml', 'config/sources.yaml', 'assets/diagram.png', 'assets/logo.svg',
  'evals/run-2026-11.json', 'evals/run-2026-12.json', 'evals/report.md', 'evals/thresholds.yaml'];
const SK_SOME = [0, 1, 2, 10, 11, 15, 16, 21, 22];
const skHash = t => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); };
const SK_KIND = { md: 'Markdown', py: 'Python', json: 'JSON', jsonl: 'JSON Lines', yaml: 'YAML', png: 'PNG image', svg: 'SVG image' };
function skFile(s, path) {
  const ext = path.split('.').pop(), base = path.split('/').pop().replace(/\.[^.]+$/, ''), h = skHash(s.name + path);
  const f = { path, kind: SK_KIND[ext], size: ext === 'png' ? (40 + h % 60) + ' KB' : ((h % 90 + 6) / 10).toFixed(1) + ' KB' };
  const fn = base.replace(/^test_/, '').replace(/-/g, '_');
  if (ext === 'md') f.md = path.startsWith('evals/')
    ? `# Evaluation report\n\n## ${s.version}\n- **Accuracy** — ${90 + h % 9}% on 25 golden queries\n- **Latency** — p95 ${(2 + (h % 20) / 10).toFixed(1)}s\n- **Safety** — no writes, no PII in logs`
    : `# ${base} template\n\nUsed by ${'`'}${s.name}${'`'} when it writes its ${base} block.\n\n## Fields\n- ${'`'}title${'`'} — one line\n- ${'`'}body${'`'} — the ${base} itself\n- ${'`'}sources${'`'} — where it came from`;
  else if (ext === 'py') f.code = path.startsWith('tests/')
    ? `"""Tests for ${fn} in the ${s.name} skill."""\nimport pytest\n\nfrom scripts.${fn} import ${fn}\n\n\ndef test_${fn}_returns_results():\n    out = ${fn}(query="quarterly revenue", limit=3)\n    assert len(out["results"]) <= 3\n\n\ndef test_${fn}_rejects_empty_query():\n    with pytest.raises(ValueError):\n        ${fn}(query="")\n`
    : `"""${fn}: part of the ${s.name} skill (${s.version})."""\nfrom .utils import load_config\n\n\ndef ${fn}(query: str, limit: int = 10) -> dict:\n    """${s.desc}"""\n    if not query:\n        raise ValueError("query is required")\n    cfg = load_config()\n    results = []\n    # ${s.type.toLowerCase()} step, with the workspace's credentials\n    return {"results": results[:limit], "sources": [], "summary": ""}\n`;
  else if (ext === 'json' || ext === 'jsonl') f.code = ext === 'jsonl'
    ? ['quarterly revenue by region', 'top 5 customers by spend', 'open incidents this week'].map(q => JSON.stringify({ query: q, expect: 'results' })).join('\n')
    : JSON.stringify(path.startsWith('config') ? { name: s.name, version: s.version, input: { query: 'string', limit: 'integer' }, output: { results: 'array', sources: 'array', summary: 'string' } }
      : path.startsWith('evals') ? { skill: s.name, version: s.version, passed: 24, failed: 1, p95_ms: 2400 + h % 1200 } : { query: 'sample', results: [{ title: 'Result one', score: 0.92 }] }, null, 2);
  else if (ext === 'yaml') f.code = path.endsWith('thresholds.yaml') ? `accuracy: 0.95\nlatency_p95_ms: 4000\nmax_pii_hits: 0\n`
    : path.endsWith('sources.yaml') ? `sources:\n  - name: primary\n    read_only: true\n  - name: fallback\n    read_only: true\n` : `limit: 10\nformat: json\ntimeout_s: 20\nretries: 2\n`;
  else if (ext === 'svg') f.code = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">\n  <path d="M4 4h16v16H4z" fill="none" stroke="currentColor"/>\n</svg>`;
  return f;
}
function filesFor(s) {
  const n = s.name === 'web-search' ? 30 : [0, 9, 30][skHash(s.name) % 3];
  const extra = n === 30 ? SK_EXTRA : SK_EXTRA.filter((_, i) => n && SK_SOME.includes(i));
  return docsFor(s).map(d => ({ path: d.file, kind: 'Markdown', size: d.size, md: d.md })).concat(extra.map(p => skFile(s, p)));
}
'''


def skills(s, sub):
    p = 'skills'
    s = MODULE + s
    s = sub(s, "const DOC_COUNT = 4;\n", "const DOC_COUNT = 4;\n" + FILES_JS, p)
    s = sub(s, "<span class=\"t-cell t-files-cell t-body2-reg\">${DOC_COUNT} files</span>",
            "<span class=\"t-cell t-files-cell t-body2-reg\">${filesFor(s).length} files</span>", p)
    s = sub(s, "['Files', docs.map(d => `<span class=\"ap-pill\">${AP.esc(d.file)}</span>`).join('')]",
            "['Files', window.CQSkillFiles ? CQSkillFiles.cell(s) : docs.map(d => `<span class=\"ap-pill\">${AP.esc(d.file)}</span>`).join('')]", p)
    return s
