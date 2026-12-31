"""Remote agent wizard: the third route becomes "Upload code".

Reads remote-agent-wizard.base.js (the wizard as it was served) and writes
remote-agent-wizard.js with the plain-API route replaced by an upload route:
a zip with agent.py and manifest.yaml, checked in the browser against the
rules the hosting intake applies, its files viewable, plus optional
environment variables and secrets copied from integrations.

    python3 wizcode.py [out.js]
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(HERE, 'remote-agent-wizard.base.js')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'remote-agent-wizard.js')


def rep(s, old, new, n=1, what=''):
    c = s.count(old)
    assert c == n, (what or old[:60], c)
    return s.replace(old, new)


def cut(s, start, end, new, what=''):
    """Replace s[start:end) where start/end are unique anchors; end is kept."""
    assert s.count(start) == 1 and s.count(end) == 1, what or start[:60]
    i, j = s.index(start), s.index(end)
    assert i < j, what
    return s[:i] + new + s[j:]


# ── icons ────────────────────────────────────────────────────────────
ICONS = '''  <symbol id="raw-i-folder" viewBox="0 0 16 16"><path d="M1.9 4.2c0-.6.5-1.1 1.1-1.1h3.3l1.4 1.5h5.3c.6 0 1.1.5 1.1 1.1v6.2c0 .6-.5 1.1-1.1 1.1H3c-.6 0-1.1-.5-1.1-1.1z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"/></symbol>
  <symbol id="raw-i-upload" viewBox="0 0 16 16"><path d="M8 10.5V2.8M4.9 5.6 8 2.5l3.1 3.1M2.6 10.4v1.4c0 .9.7 1.6 1.6 1.6h7.6c.9 0 1.6-.7 1.6-1.6v-1.4" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="raw-i-download" viewBox="0 0 16 16"><path d="M8 2.6v7.7M4.9 7.4 8 10.5l3.1-3.1M2.6 10.4v1.4c0 .9.7 1.6 1.6 1.6h7.6c.9 0 1.6-.7 1.6-1.6v-1.4" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></symbol>
'''

# ── step 2: the choice card ─────────────────────────────────────────
CHOICE_OLD = '''            <button class="rw-choice" data-proto="rest">
              <span class="rw-choice__top">
                <span class="rw-choice__ico"><svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#raw-i-api"/></svg></span>
                <svg class="cq-ic rw-choice__tick" width="18" height="18" viewBox="0 0 16 16"><use href="#raw-ic-tick"/></svg>
              </span>
              <span class="rw-choice__name cq-body2-med">It is a plain API</span>
              <span class="rw-choice__note cq-caption-reg">
                A normal web service. Cogentiq wraps it as an agent.
              </span>
            </button>'''
CHOICE_NEW = '''            <button class="rw-choice" data-proto="code">
              <span class="rw-choice__top">
                <span class="rw-choice__ico"><svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#raw-i-upload"/></svg></span>
                <svg class="cq-ic rw-choice__tick" width="18" height="18" viewBox="0 0 16 16"><use href="#raw-ic-tick"/></svg>
              </span>
              <span class="rw-choice__name cq-body2-med">Upload code</span>
              <span class="rw-choice__note cq-caption-reg">
                You wrote the agent. Cogentiq builds it and runs it for you.
              </span>
            </button>'''

# ── step 2: the upload route ────────────────────────────────────────
CODE_HTML = '''<!-- ── Upload code ──
             The agent is code someone wrote: agent.py with an Agent class and
             a manifest.yaml naming it and its skills. Cogentiq builds it onto
             its own runtime and runs it, so there is no address or credential
             to ask for: only the bundle, and whatever settings the code reads. -->
        <div class="rw-group" data-only="code">
          <div class="rw-group__head">
            <span class="rw-label cq-caption-med">AGENT BUNDLE<span class="rw-req">*</span></span>
            <button class="rw-cfg__add rw-group__end" id="codeStarter" type="button">
              <svg class="cq-ic" width="14" height="14" viewBox="0 0 16 16"><use href="#raw-i-download"/></svg>
              Download a starter
            </button>
          </div>

          <div id="codeEmpty">
            <div class="rw-up">
              <button class="rw-drop rw-up__drop" id="codeDrop" type="button">
                <span class="rw-drop__ic"><svg class="cq-ic" width="20" height="20" viewBox="0 0 16 16"><use href="#raw-i-upload"/></svg></span>
                <span class="rw-drop__t cq-body2-med">Drop a .zip here, or <span class="rw-drop__link">browse</span></span>
                <span class="rw-drop__s cq-caption-reg">Up to 50 MB</span>
              </button>
              <div class="rw-up__guide">
                <span class="rw-up__gt cq-caption-med">What goes in the zip</span>
                <ul class="rw-tree">
                  <li class="rw-tree__row"><svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#raw-i-folder"/></svg><span class="rw-mono">my-agent/</span></li>
                  <li class="rw-tree__row rw-tree__row--in"><svg class="cq-ic is-py" width="16" height="16" viewBox="0 0 16 16"><use href="#raw-i-code"/></svg><span class="rw-mono">agent.py</span><span class="rw-tree__note cq-caption-reg">class Agent, with run(message)</span></li>
                  <li class="rw-tree__row rw-tree__row--in"><svg class="cq-ic is-yaml" width="16" height="16" viewBox="0 0 16 16"><use href="#raw-i-doc"/></svg><span class="rw-mono">manifest.yaml</span><span class="rw-tree__note cq-caption-reg">name, description, skills</span></li>
                  <li class="rw-tree__row rw-tree__row--in"><svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#raw-i-folder"/></svg><span class="rw-mono">helpers/</span><span class="rw-tree__note cq-caption-reg">optional: .py files it imports</span></li>
                </ul>
                <p class="rw-up__rule cq-caption-reg">
                  <svg class="cq-ic" width="14" height="14" viewBox="0 0 16 16"><use href="#raw-i-info"/></svg>
                  <span>Leave out requirements.txt and any Dockerfile. Cogentiq provides the libraries.</span>
                </p>
              </div>
            </div>
            <button class="rw-picker__act" id="codeSample" type="button" style="margin-top:8px">Use the sample bundle instead</button>
          </div>

          <div class="rw-bundle" id="codeFile" hidden>
            <div class="rw-bundle__row">
              <span class="rw-file__ic"><svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#raw-i-code"/></svg></span>
              <span class="rw-file__id">
                <span class="rw-file__name cq-body2-med" id="codeFileName">agent.zip</span>
                <span class="rw-file__sub cq-caption-reg" id="codeFileSub">Checking…</span>
              </span>
              <span class="rw-spin" id="codeSpin"></span>
              <button class="cq-btn cq-btn--tonal cq-btn--sm" id="codeView" type="button">View files</button>
              <button class="cq-icon-btn cq-icon-btn--sm" id="codeFileX" type="button" aria-label="Remove this bundle" title="Remove">
                <svg class="cq-ic" width="16" height="16" viewBox="0 0 16 16"><use href="#raw-i-x"/></svg>
              </button>
            </div>
            <!-- One line when every rule passes; the list opens by itself
                 when one fails, with the reason under the rule it broke. -->
            <button class="rw-bundle__sum" id="codeSum" type="button" aria-expanded="false" aria-controls="codeChecks">
              <span class="rw-bundle__mark" id="codeSumMark"></span>
              <span class="cq-caption-med" id="codeSumText"></span>
              <span class="rw-bundle__more cq-caption-reg" id="codeSumMore">Show checks</span>
            </button>
            <ul class="rw-checks" id="codeChecks" hidden></ul>
          </div>
        </div>

        <div class="rw-group" data-only="code" id="codeIdGroup" hidden>
          <span class="rw-label cq-caption-med">FROM MANIFEST.YAML</span>
          <div class="rw-ident" id="codeIdent"></div>
        </div>

        <div class="rw-group" data-only="code">
          <div class="rw-group__head">
            <span class="rw-label cq-caption-med">CONFIGURATION</span>
            <span class="rw-opt-tag cq-caption-reg">Optional</span>
          </div>
          <div class="rw-cfg" id="codeCfg">
            <div class="rw-cfg__sec">
              <span class="rw-cfg__head">
                <span class="cq-body2-med">Environment variables</span>
                <span class="rw-cfg__sub cq-caption-reg">Plain settings your code reads, like a region or a model name.</span>
              </span>
              <div class="rw-cfg__rows" id="codeEnvRows"></div>
              <button class="rw-cfg__add" id="codeEnvAdd" type="button">
                <svg class="cq-ic" width="14" height="14" viewBox="0 0 16 16"><use href="#raw-i-plus"/></svg>
                Add variable
              </button>
            </div>
            <div class="rw-cfg__sec">
              <span class="rw-cfg__head">
                <span class="cq-body2-med">Secrets</span>
                <span class="rw-cfg__sub cq-caption-reg">Copied from an integration you own when the agent starts, so no key is typed here.</span>
              </span>
              <div class="rw-cfg__rows" id="codeSecRows"></div>
              <button class="rw-cfg__add" id="codeSecAdd" type="button">
                <svg class="cq-ic" width="14" height="14" viewBox="0 0 16 16"><use href="#raw-i-plus"/></svg>
                Add secret
              </button>
            </div>
          </div>
          <div class="rw-callout cq-caption-reg">
            <svg class="cq-ic" width="14" height="14" viewBox="0 0 16 16"><use href="#raw-i-shield"/></svg>
            <span>Runs inside Cogentiq only. Agents, workflows and assistants here can call it; it never gets a public address.</span>
          </div>
        </div>

        '''

# ── the comparison sheet ────────────────────────────────────────────
CMP = [
    ('<span class="rw-cmp__head cq-body2-med">A plain API</span>', '<span class="rw-cmp__head cq-body2-med">Upload code</span>'),
    ('All you have is an <b>API</b> — a URL, some endpoints and a key.',
     'You wrote the agent yourself, in <b>Python</b>, and want Cogentiq to run it.'),
    ('The base URL, its API documentation, and a key.',
     'A <b>.zip</b> with agent.py and manifest.yaml, and any settings it reads.'),
    ('Cogentiq builds the agent around your API and hosts it.',
     'Cogentiq builds and hosts it, inside the workspace, with no public address.'),
    ('''<b style="color:var(--text-primary);font-weight:500">a plain API</b> when all you have is
        a spec and you would rather Cogentiq build the adapter than map the fields yourself.''',
     '''<b style="color:var(--text-primary);font-weight:500">Upload code</b> when you wrote the
        agent and want Cogentiq to build it and run it for you.'''),
]

# ── the file viewer, over the wizard ────────────────────────────────
BUN_HTML = '''
<!-- ── The files in a bundle ──
     Opened from the uploaded bundle and closed back to the step. The list
     comes from the zip's directory; a file is unpacked when it is opened. -->
<div class="cq-scrim" id="bunScrim" role="dialog" aria-modal="true" aria-labelledby="bunTitle">
  <div class="cq-modal rw-bun">
    <div class="cq-modal__head">
      <span class="rw-modal__title">
        <svg class="cq-ic" width="18" height="18" viewBox="0 0 16 16" style="color:var(--text-coloured-blue)"><use href="#raw-i-code"/></svg>
        <span class="cq-body1-med" id="bunTitle">agent.zip</span>
        <span class="rw-bun__meta cq-caption-reg" id="bunMeta"></span>
      </span>
      <button class="cq-icon-btn" id="bunX" aria-label="Close" title="Close">
        <svg class="cq-ic" width="20" height="20" viewBox="0 0 16 16"><use href="#raw-i-x"/></svg>
      </button>
    </div>
    <div class="rw-bun__body">
      <nav class="rw-bun__tree" id="bunTree" aria-label="Files in the bundle"></nav>
      <section class="rw-bun__view">
        <div class="rw-bun__bar">
          <span class="rw-mono rw-bun__path" id="bunPath"></span>
          <span class="cq-tag" id="bunLang"></span>
          <button class="rw-json__copy cq-caption-reg" id="bunCopy" type="button">Copy</button>
        </div>
        <div class="rw-bun__code" id="bunCode"></div>
      </section>
    </div>
  </div>
</div>
'''

CSS_ADD = r'''
.raw .rw-group__end{margin-left: auto;}
.raw .rw-up{display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;}
.raw .rw-up__drop{height: 100%; justify-content: center; padding: 20px;}
.raw .rw-up__guide{display: flex; flex-direction: column; gap: 12px; padding: 14px 16px;
      border-radius: var(--radius-lg); border: 1px solid var(--rw-well-border);}
.raw .rw-up__gt{color: var(--text-secondary);}
.raw .rw-tree{list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px;}
.raw .rw-tree__row{position: relative; display: flex; align-items: center; gap: 8px; min-width: 0; color: var(--text-primary);}
.raw .rw-tree__row .cq-ic{flex: none; color: var(--text-teritiary);}
.raw .rw-tree__row .cq-ic.is-py{color: var(--text-coloured-blue);}
.raw .rw-tree__row .cq-ic.is-yaml{color: var(--text-coloured-cyan);}
.raw .rw-tree__row--in{padding-left: 22px;}
.raw .rw-tree__row--in::before{content: ""; position: absolute; left: 7.5px; top: -16px; height: 24px; width: 10px;
      border-left: 1px solid var(--rw-well-border); border-bottom: 1px solid var(--rw-well-border); border-bottom-left-radius: 4px;}
.raw .rw-tree__note{margin-left: auto; padding-left: 8px; color: var(--text-teritiary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
.raw .rw-up__rule{display: flex; align-items: flex-start; gap: 6px; margin: 0; padding-top: 12px;
      border-top: 1px solid var(--rw-well-border); color: var(--text-teritiary);}
.raw .rw-up__rule .cq-ic{flex: none; margin-top: 1px;}

.raw .rw-bundle{border-radius: var(--radius-lg); background: var(--rw-well); border: 1px solid var(--rw-well-border); overflow: hidden;}
.raw .rw-bundle.is-bad{border-color: color-mix(in srgb, var(--rw-required) 45%, var(--rw-well-border));}
.raw .rw-bundle__row{display: flex; align-items: center; gap: 10px; padding: 12px;}
.raw .rw-bundle__sum{width: 100%; display: flex; align-items: center; gap: 8px; padding: 10px 12px;
      border-top: 1px solid var(--rw-well-border); color: var(--text-coloured-green); text-align: left; cursor: pointer;}
.raw .rw-bundle__sum:disabled{cursor: default;}
.raw .rw-bundle__sum.is-bad{color: var(--rw-required);}
.raw .rw-bundle__mark{width: 16px; height: 16px; flex: none; border-radius: 50%;
      display: inline-flex; align-items: center; justify-content: center; background: currentColor;}
.raw .rw-bundle__mark .cq-ic{color: var(--backgrounds-page-bg-1);}
.raw .rw-bundle__more{margin-left: auto; color: var(--text-coloured-blue);}
.raw .rw-bundle__sum:not(:disabled):hover .rw-bundle__more{text-decoration: underline;}
.raw .rw-checks{list-style: none; margin: 0; padding: 2px 12px 12px; display: flex; flex-direction: column; gap: 8px;}
.raw .rw-check{display: flex; align-items: flex-start; gap: 8px;}
.raw .rw-check__mark{width: 16px; height: 16px; flex: none; border-radius: 50%; box-sizing: border-box;
      display: inline-flex; align-items: center; justify-content: center;}
.raw .rw-check.is-ok .rw-check__mark{color: var(--text-coloured-green); background: var(--backgrounds-badge-green); border: 1px solid var(--strokes-colour-green);}
.raw .rw-check.is-bad .rw-check__mark{color: var(--rw-required); background: color-mix(in srgb, var(--rw-required) 14%, transparent); border: 1px solid color-mix(in srgb, var(--rw-required) 40%, transparent);}
.raw .rw-check.is-skip .rw-check__mark{border: 1px dashed var(--strokes-checkbox-default);}
.raw .rw-check__txt{display: flex; flex-direction: column; gap: 2px; min-width: 0; color: var(--text-secondary);}
.raw .rw-check.is-skip .rw-check__txt{color: var(--text-teritiary);}
.raw .rw-check__why{color: var(--rw-required); overflow-wrap: anywhere;}
.raw .rw-check.is-skip .rw-check__why{color: var(--text-teritiary);}

.raw .rw-ident{display: flex; flex-direction: column; gap: 12px; padding: 14px 16px;
      border-radius: var(--radius-lg); border: 1px solid var(--rw-well-border);}
.raw .rw-ident__top{display: flex; align-items: center; gap: 8px; min-width: 0;}
.raw .rw-ident__name{color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;}
.raw .rw-ident__desc{margin: -6px 0 0; color: var(--text-secondary);}
.raw .rw-ident__skills{display: flex; flex-direction: column; gap: 8px;}
.raw .rw-ident__sh{color: var(--text-teritiary);}
.raw .rw-skill{display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: var(--radius-md); background: var(--rw-well);}
.raw .rw-skill__top{display: flex; align-items: baseline; gap: 8px; min-width: 0;}
.raw .rw-skill__name{color: var(--text-primary);}
.raw .rw-skill__id{color: var(--text-teritiary);}
.raw .rw-skill__desc{color: var(--text-secondary);}
.raw .rw-skill__ex{color: var(--text-teritiary);}
.raw .rw-ident__note{margin: 0; color: var(--text-teritiary);}

.raw .rw-opt-tag{color: var(--text-teritiary);}
.raw .rw-cfg{display: flex; flex-direction: column; border-radius: var(--radius-lg); border: 1px solid var(--rw-well-border);}
.raw .rw-cfg__sec{display: flex; flex-direction: column; gap: 10px; padding: 14px 16px;}
.raw .rw-cfg__sec + .rw-cfg__sec{border-top: 1px solid var(--rw-well-border);}
.raw .rw-cfg__head{display: flex; flex-direction: column; gap: 2px; color: var(--text-primary);}
.raw .rw-cfg__sub{color: var(--text-teritiary);}
.raw .rw-cfg__rows{display: flex; flex-direction: column; gap: 8px;}
.raw .rw-cfg__rows:empty{display: none;}
.raw .rw-cfg__row{display: grid; grid-template-columns: 200px minmax(0, 1fr) 24px; gap: 8px; align-items: center;}
.raw .rw-modal .rw-cfg__row .cq-control{height: 36px; padding: 0 10px;}
.raw .rw-cfg__name input{font: 400 12px/16px var(--font-geist-mono); letter-spacing: 0;}
.raw .rw-cfg__row.is-bad .rw-cfg__name, .raw .rw-cfg__row.is-bad-val .rw-cfg__val{border-color: var(--rw-required);}
.raw .rw-cfg__err{grid-column: 1 / -1; margin-top: -2px; color: var(--rw-required);}
.raw .rw-cfg__err[hidden]{display: none;}
.raw .rw-cfg__val select{color: var(--text-primary);}
.raw .rw-cfg__val select:invalid, .raw .rw-cfg__val select.is-empty{color: var(--text-teritiary);}
.raw .rw-cfg__val .cq-ic{pointer-events: none;}
.raw .rw-cfg__add{align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; color: var(--text-coloured-blue);
      font: 400 var(--fs-caption)/var(--fs-body-2) var(--font-geist); letter-spacing: -0.24px; white-space: nowrap;}
.raw .rw-cfg__add:hover{text-decoration: underline;}
.raw .rw-callout{display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px;
      border-radius: var(--radius-md); background: var(--rw-well); color: var(--text-secondary);}
.raw .rw-callout .cq-ic{flex: none; margin-top: 1px; color: var(--text-coloured-blue);}

.raw .rw-bun{width: min(1000px, calc(100vw - 48px)); height: min(640px, calc(100vh - 48px));}
.raw .rw-bun__meta{color: var(--text-teritiary);}
.raw .rw-bun__body{flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 240px minmax(0, 1fr);}
.raw .rw-bun__tree{min-height: 0; overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 2px;
      border-right: 1px solid var(--strokes-card-default);}
.raw .rw-bt{flex: none; width: 100%; height: 30px; display: flex; align-items: center; gap: 8px;
      padding: 0 8px 0 calc(8px + var(--d, 0) * 16px); border-radius: var(--radius-sm); text-align: left;
      color: var(--text-secondary); font: 400 var(--fs-body-3)/var(--lh-body-3) var(--font-geist); letter-spacing: -0.56px;}
.raw .rw-bt span{overflow: hidden; text-overflow: ellipsis; white-space: nowrap;}
.raw .rw-bt .cq-ic{flex: none; color: var(--text-teritiary);}
.raw .rw-bt--dir{color: var(--text-primary);}
.raw button.rw-bt{cursor: pointer;}
.raw button.rw-bt:hover{background: var(--rw-well);}
.raw button.rw-bt:focus-visible{outline: 2px solid var(--strokes-type-focus); outline-offset: -2px;}
.raw .rw-bt.is-on, .raw button.rw-bt.is-on:hover{background: var(--backgrounds-badge-blue); color: var(--text-coloured-blue);}
.raw .rw-bt.is-on .cq-ic{color: currentColor;}
.raw .rw-bun__view{display: flex; flex-direction: column; min-width: 0; min-height: 0;}
.raw .rw-bun__bar{flex: none; height: 40px; display: flex; align-items: center; gap: 8px; padding: 0 16px;
      border-bottom: 1px solid var(--strokes-card-default);}
.raw .rw-bun__path{flex: 1 1 auto; min-width: 0; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;}
.raw .rw-bun__code{flex: 1 1 auto; min-height: 0; overflow: auto; background: var(--rw-well);}
.raw .rw-code{min-width: max-content; padding: 10px 0; color: var(--text-primary); font: 400 12px/20px var(--font-geist-mono);}
.raw .rw-ln{display: flex;}
.raw .rw-ln__n{flex: none; width: 48px; padding-right: 16px; text-align: right; color: var(--text-teritiary); user-select: none;}
.raw .rw-ln__t{white-space: pre; padding-right: 16px;}
.raw .rw-tk-c{color: var(--text-teritiary); font-style: italic;}
.raw .rw-tk-s{color: var(--text-coloured-green);}
.raw .rw-tk-k{color: var(--text-coloured-indigo);}
.raw .rw-tk-n{color: var(--text-coloured-orange);}
.raw .rw-tk-y{color: var(--text-coloured-cyan);}
.raw .rw-bun__msg{padding: 24px 16px; color: var(--text-teritiary);}
'''

# ── behaviour ───────────────────────────────────────────────────────
CODE_JS = r'''/* ── Upload code ──
   The zip is read here, in the browser: its directory gives every file's
   name, flags and size without unpacking anything, and manifest.yaml is the
   one file inflated. That is enough to apply the rules the hosting intake
   applies, so a bundle that cannot be hosted is refused with the rule it
   broke. The server checks it all again. */
const BUNDLE = { zipBytes: 50 * 1048576, unpacked: 200 * 1048576, members: 5000, ratio: 100 };
const NO_FILE = /^(dockerfile.*|\.dockerignore|requirements.*\.txt|setup\.py|setup\.cfg|pyproject\.toml|pipfile(\.lock)?|poetry\.lock|uv\.lock)$/i;
const NO_IDENTITY = ['capabilities', 'defaultInputModes', 'defaultOutputModes', 'supportedInterfaces',
  'url', 'extensions', 'security', 'securitySchemes', 'securityRequirements'];
const CHECKS = ['zip', 'limits', 'safe', 'libs', 'layout', 'manifest'];
const CHECK_LABEL = {
  zip: 'A ZIP archive',
  limits: 'Within the size limits',
  safe: 'No unsafe paths, links or encrypted files',
  libs: 'No requirements, lock files or Dockerfile',
  layout: 'agent.py and manifest.yaml side by side, at the top or in one folder',
  manifest: 'manifest.yaml has a valid identity block'
};
const fmtSize = n => n < 1024 ? `${n} B` : n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function zipEntries(buf) {
  const dv = new DataView(buf);
  let end = -1;
  for (let p = buf.byteLength - 22; p >= Math.max(0, buf.byteLength - 65557); p--) {
    if (dv.getUint32(p, true) === 0x06054b50) { end = p; break; }
  }
  if (end < 0) throw new Error('This file is not a ZIP archive.');
  const count = dv.getUint16(end + 10, true), dec = new TextDecoder(), out = [];
  let p = dv.getUint32(end + 16, true);
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('The ZIP directory is damaged.');
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    out.push({
      name: dec.decode(new Uint8Array(buf, p + 46, nl)),
      flags: dv.getUint16(p + 8, true), method: dv.getUint16(p + 10, true),
      csize: dv.getUint32(p + 20, true), usize: dv.getUint32(p + 24, true),
      mode: (dv.getUint32(p + 38, true) >>> 16) & 0xFFFF, at: dv.getUint32(p + 42, true)
    });
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function zipText(buf, e) {
  const dv = new DataView(buf);
  const start = e.at + 30 + dv.getUint16(e.at + 26, true) + dv.getUint16(e.at + 28, true);
  const data = new Uint8Array(buf, start, e.csize);
  if (e.method === 0) return new TextDecoder().decode(data);
  if (e.method !== 8 || typeof DecompressionStream === 'undefined') throw new Error(`${e.name.split('/').pop()} uses a compression this browser cannot read.`);
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}

/* Just enough YAML for an identity block: nested mappings, lists of
   mappings, quoted strings and [inline, lists]. Anything fancier is
   refused with a message rather than guessed at. */
function yamlValue(v) {
  v = v.trim();
  if (v === '') return null;
  if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(',').map(yamlValue).filter(x => x !== null && x !== '');
  if (/^(".*"|'.*')$/.test(v)) return v.slice(1, -1);
  if (/^[|>]/.test(v)) throw new Error('multi-line values (| or >) are not supported; keep each value on one line.');
  return v;
}
function yamlBlock(lines, i, indent) {
  const ind = l => l.length - l.trimStart().length;
  if (lines[i].trimStart().startsWith('- ')) {
    const arr = [];
    while (i < lines.length && ind(lines[i]) === indent && lines[i].trimStart().startsWith('- ')) {
      const rest = lines[i].trimStart().slice(2);
      if (/^[\w.-]+:(\s|$)/.test(rest)) {
        lines[i] = ' '.repeat(indent + 2) + rest;
        const [v, n] = yamlBlock(lines, i, indent + 2);
        arr.push(v); i = n;
      } else { arr.push(yamlValue(rest)); i++; }
    }
    return [arr, i];
  }
  const obj = {};
  while (i < lines.length && ind(lines[i]) === indent && !lines[i].trimStart().startsWith('- ')) {
    const t = lines[i].trim(), k = t.indexOf(':');
    if (k < 1) throw new Error(`cannot read the line "${t}".`);
    const key = t.slice(0, k).trim(), val = t.slice(k + 1);
    i++;
    if (val.trim()) obj[key] = yamlValue(val);
    else if (i < lines.length && ind(lines[i]) > indent) { const [v, n] = yamlBlock(lines, i, ind(lines[i])); obj[key] = v; i = n; }
    else obj[key] = null;
  }
  if (i < lines.length && ind(lines[i]) > indent) throw new Error(`unexpected indentation at "${lines[i].trim()}".`);
  return [obj, i];
}
function parseYaml(text) {
  const lines = text.replace(/\t/g, '  ').split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith('#'));
  if (!lines.length) throw new Error('the file is empty.');
  return yamlBlock(lines, 0, lines[0].length - lines[0].trimStart().length)[0];
}
/* The identity rules, in words a person can act on. */
function identityProblems(doc) {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return ['It must be a mapping with an identity block.'];
  const extra = Object.keys(doc).filter(k => !['identity', 'manifest_version', 'kind'].includes(k));
  if (extra.length) return [`Only the identity block belongs here; Cogentiq writes the rest. Remove ${extra.join(', ')}.`];
  const id = doc.identity;
  if (!id || typeof id !== 'object') return ['It needs an identity block.'];
  const out = [];
  if (!id.name) out.push('identity.name is missing.');
  const bad = NO_IDENTITY.filter(k => k in id);
  if (bad.length) out.push(`identity cannot set ${bad.join(', ')}; Cogentiq fills those in.`);
  const seen = new Set();
  (Array.isArray(id.skills) ? id.skills : id.skills ? [null] : []).forEach((k, n) => {
    if (!k || typeof k !== 'object' || !k.id || !k.name) out.push(`Skill ${n + 1} needs an id and a name.`);
    else if (seen.has(k.id)) out.push(`The skill id "${k.id}" is used twice.`);
    else seen.add(k.id);
  });
  return out;
}

async function inspectBundle(file) {
  const checks = [];
  const add = (k, ok, why, label) => checks.push({ k, ok, why: why || '', label: label || CHECK_LABEL[k] });
  if (file.size > BUNDLE.zipBytes) {
    add('limits', false, `This file is ${fmtSize(file.size)}; the limit is 50 MB.`);
    return { ok: false, checks, size: file.size };
  }
  const buf = await file.arrayBuffer();
  let entries;
  try { entries = zipEntries(buf); } catch (e) { add('zip', false, e.message); return { ok: false, checks, size: file.size }; }
  add('zip', true);

  const files = entries.filter(e => !e.name.endsWith('/'));
  const unpacked = entries.reduce((n, e) => n + e.usize, 0);
  const packed = entries.reduce((n, e) => n + e.csize, 0) || 1;
  add('limits', entries.length <= BUNDLE.members && unpacked <= BUNDLE.unpacked && unpacked / packed <= BUNDLE.ratio,
    entries.length > BUNDLE.members ? 'It holds more than 5,000 files.'
      : unpacked > BUNDLE.unpacked ? 'It unpacks to more than 200 MB.' : 'It compresses too well to be ordinary code.',
    `Within the size limits: ${plural(files.length, 'file')}, ${fmtSize(unpacked)} unpacked`);

  const unsafe = entries.filter(e => e.name.startsWith('/') || /^[A-Za-z]:/.test(e.name) || e.name.split('/').includes('..')
    || (e.flags & 1) || (e.mode & 0xF000) === 0xA000);
  add('safe', !unsafe.length, unsafe.length ? `Check ${unsafe.slice(0, 3).map(e => e.name).join(', ')}.` : '');

  const banned = files.filter(e => NO_FILE.test(e.name.split('/').pop()));
  add('libs', !banned.length, banned.length ? `Remove ${banned.slice(0, 4).map(e => e.name).join(', ')}. Cogentiq provides the libraries.` : '');

  /* The root is the top of the zip, or its one folder. */
  const has = n => files.some(e => e.name === n);
  const roots = [...new Set(files.map(e => e.name.split('/')).filter(p => p.length === 2 && p[1] === 'manifest.yaml').map(p => p[0] + '/'))];
  const root = has('manifest.yaml') ? '' : roots.length === 1 ? roots[0] : null;
  const layoutOk = root !== null && has(root + 'agent.py');
  add('layout', layoutOk, root === null
    ? (roots.length > 1 ? 'More than one folder holds a manifest.yaml.' : 'There is no manifest.yaml at the top or one folder down.')
    : layoutOk ? '' : `There is no agent.py next to ${root}manifest.yaml.`);

  let identity = null;
  if (root !== null) {
    try {
      const doc = parseYaml(await zipText(buf, files.find(e => e.name === root + 'manifest.yaml')));
      const problems = identityProblems(doc);
      add('manifest', !problems.length, problems.join(' '));
      if (!problems.length) identity = doc.identity;
    } catch (e) { add('manifest', false, `manifest.yaml: ${e.message}`); }
  }
  return {
    ok: checks.length === CHECKS.length && checks.every(c => c.ok), checks, identity, root: root || '',
    size: file.size, unpacked, files: files.length, py: files.filter(e => e.name.endsWith('.py')).length,
    /* Kept so any file can be opened from "View files". */
    buf, entries
  };
}

/* The weather sample: what checking a real upload of it finds, with its
   files carried here so "View files" shows real code. */
const CODE_SAMPLE = {
  name: 'weather.zip', size: 2048, unpacked: 1630, files: 4, py: 3, root: 'weather/',
  contents: {
    'weather/agent.py': '"""Sample hosted agent: canned forecasts, remembers the last city per context."""\n\nfrom helpers.forecast import forecast_for\n\n_last_city: dict[str, str] = {}\n\n\nclass Agent:\n    def run(self, message: str, *, context_id: str | None = None) -> str:\n        words = [w.strip("?.,!").title() for w in message.split()]\n        city = next((w for w in words if w in {"Pune", "Mumbai", "Delhi", "Bengaluru"}), None)\n        if city is None and context_id in _last_city:\n            city = _last_city[context_id]\n        if city is None:\n            return "Which city? I know Pune, Mumbai, Delhi and Bengaluru."\n        if context_id:\n            _last_city[context_id] = city\n        return forecast_for(city)\n',
    'weather/helpers/__init__.py': '',
    'weather/helpers/forecast.py': '_DATA = {"Pune": "Sunny, 31°C", "Mumbai": "Humid, 33°C", "Delhi": "Hazy, 29°C", "Bengaluru": "Cloudy, 26°C"}\n\n\ndef forecast_for(city: str) -> str:\n    return f"{city} tomorrow: {_DATA[city]}"\n',
    'weather/manifest.yaml': 'identity:\n  name: Hosted weather sample\n  description: Answers weather questions with canned data.\n  version: "1.0.0"\n  skills:\n    - id: forecast\n      name: Forecast\n      description: Tomorrow\'s forecast for a city.\n      examples: ["Weather in Pune tomorrow?"]\n'
  },
  identity: {
    name: 'Hosted weather sample', description: 'Answers weather questions with canned data.', version: '1.0.0',
    skills: [{ id: 'forecast', name: 'Forecast', description: 'Tomorrow\u2019s forecast for a city.', examples: ['Weather in Pune tomorrow?'] }]
  }
};

/* A starter that passes every check as it stands, written as a plain
   (stored) zip so nothing beyond the browser is needed to make it. */
const STARTER = {
  'my-agent/agent.py': '"""Cogentiq calls Agent().run with every message the agent is sent."""\n\n\nclass Agent:\n    def run(self, message: str, *, context_id: str | None = None) -> str:\n        # Replace this with what your agent does. Other .py files in the\n        # zip can be imported; the platform provides the libraries.\n        return f"You said: {message}"\n',
  'my-agent/manifest.yaml': '# Only the identity block goes here. Cogentiq writes the rest.\nidentity:\n  name: My agent\n  description: What this agent does, in one sentence.\n  version: "0.1.0"\n  skills:\n    - id: reply\n      name: Reply\n      description: Answers a message.\n      examples: ["Hello"]\n'
};
function crc32(u8) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) {
    let c = (crc ^ u8[i]) & 0xFF;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function storedZip(files) {
  const enc = new TextEncoder(), body = [], dir = [];
  let off = 0;
  Object.entries(files).forEach(([name, text]) => {
    const n = enc.encode(name), d = enc.encode(text), crc = crc32(d);
    const lh = new DataView(new ArrayBuffer(30)), ch = new DataView(new ArrayBuffer(46));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
    lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true); lh.setUint32(18, d.length, true); lh.setUint32(22, d.length, true);
    lh.setUint16(26, n.length, true);
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 0x0314, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
    ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true); ch.setUint32(20, d.length, true); ch.setUint32(24, d.length, true);
    ch.setUint16(28, n.length, true); ch.setUint32(38, 0x81A40000, true); ch.setUint32(42, off, true);
    body.push(lh, n, d); dir.push(ch, n); off += 30 + n.length + d.length;
  });
  const end = new DataView(new ArrayBuffer(22)), count = Object.keys(files).length;
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, count, true); end.setUint16(10, count, true);
  end.setUint32(12, dir.reduce((s, p) => s + p.byteLength, 0), true); end.setUint32(16, off, true);
  return new Blob([...body, ...dir, end], { type: 'application/zip' });
}

function paintCodeFile() {
  const f = wiz.codeFile;
  $('codeEmpty').hidden = !!f;
  $('codeFile').hidden = !f;
  $('codeIdGroup').hidden = wiz.proto !== 'code' || !f || f.state !== 'ok';
  if (!f) return;
  const busy = f.state === 'checking';
  $('codeFile').classList.toggle('is-bad', f.state === 'bad');
  $('codeFileName').textContent = f.name;
  $('codeSpin').hidden = !busy;
  /* Worth opening for a refused bundle too, as long as it was a readable
     zip: that is when seeing what is in it helps most. */
  $('codeView').hidden = busy || !(f.contents || f.entries);
  $('codeFileSub').textContent = busy ? 'Checking the bundle…'
    : [f.size != null ? fmtSize(f.size) : '', f.files != null ? `${plural(f.files, 'file')}, ${f.py} Python` : ''].filter(Boolean).join(' · ');

  const sum = $('codeSum'), checks = f.checks || [];
  const bad = checks.filter(c => !c.ok).length;
  sum.hidden = busy;
  sum.classList.toggle('is-bad', !!bad);
  sum.disabled = !!bad;
  $('codeSumMark').innerHTML = ic(bad ? 'i-x' : 'i-check', 12);
  $('codeSumText').textContent = bad
    ? (bad === 1 ? 'This bundle fails a check, so it cannot be hosted' : `This bundle fails ${bad} checks, so it cannot be hosted`)
    : `Passes all ${CHECKS.length} checks`;
  const open = !!bad || wiz.chkOpen;
  $('codeSumMore').textContent = bad ? '' : open ? 'Hide checks' : 'Show checks';
  sum.setAttribute('aria-expanded', String(open));
  $('codeChecks').hidden = busy || !open;
  $('codeChecks').innerHTML = CHECKS.map(k => {
    const c = checks.find(x => x.k === k);
    const st = !c ? 'skip' : c.ok ? 'ok' : 'bad';
    return `<li class="rw-check is-${st}">
      <span class="rw-check__mark">${st === 'ok' ? ic('i-check', 10) : st === 'bad' ? ic('i-x', 10) : ''}</span>
      <span class="rw-check__txt cq-caption-reg">${esc(c ? c.label : CHECK_LABEL[k])}${st === 'bad' && c.why
        ? `<span class="rw-check__why">${esc(c.why)}</span>` : ''}${st === 'skip' ? '<span class="rw-check__why">Not checked yet: fix the one above first.</span>' : ''}</span>
    </li>`;
  }).join('');
  if (f.state === 'ok') paintIdent(f.identity);
}

function paintIdent(id) {
  const skills = id.skills || [];
  $('codeIdent').innerHTML = `
    <span class="rw-ident__top">
      <span class="rw-ident__name cq-body2-med">${esc(id.name)}</span>
      ${id.version ? `<span class="cq-tag rw-mono">v${esc(String(id.version).replace(/^v/, ''))}</span>` : ''}
    </span>
    ${id.description ? `<p class="rw-ident__desc cq-caption-reg">${esc(id.description)}</p>` : ''}
    <div class="rw-ident__skills">
      <span class="rw-ident__sh cq-caption-med">${skills.length ? `Skills · ${skills.length}` : 'Skills'}</span>
      ${skills.length ? skills.map(k => `
        <div class="rw-skill">
          <span class="rw-skill__top"><span class="rw-skill__name cq-body2-med">${esc(k.name)}</span><span class="rw-skill__id rw-mono">${esc(k.id)}</span></span>
          ${k.description ? `<span class="rw-skill__desc cq-caption-reg">${esc(k.description)}</span>` : ''}
          ${(k.examples || []).length ? `<span class="rw-skill__ex cq-caption-reg">e.g. “${esc(k.examples[0])}”</span>` : ''}
        </div>`).join('') : '<span class="rw-note cq-caption-reg">None declared. Other agents can still send it a plain message.</span>'}
    </div>
    <p class="rw-ident__note cq-caption-reg">These go on the agent card. The Agents page uses the name and description from step 1.</p>`;
}

async function takeBundle(file) {
  const name = file.name;
  wiz.codeFile = { name, state: 'checking' };
  wiz.chkOpen = false;
  paintCodeFile(); paintFoot();
  const started = Date.now();
  let r;
  try { r = await inspectBundle(file); }
  catch (e) { r = { ok: false, checks: [{ k: 'zip', ok: false, label: CHECK_LABEL.zip, why: e.message }], size: file.size }; }
  /* A check that finishes instantly reads as one that never ran. */
  await new Promise(ok => setTimeout(ok, Math.max(0, 600 - (Date.now() - started))));
  if (!wiz.codeFile || wiz.codeFile.name !== name) return;
  wiz.codeFile = Object.assign({ name, state: r.ok ? 'ok' : 'bad' }, r);
  paintCodeFile(); paintFoot();
}
function takeSample() {
  wiz.codeFile = { name: CODE_SAMPLE.name, state: 'checking' };
  wiz.chkOpen = false;
  paintCodeFile(); paintFoot();
  setTimeout(() => {
    if (!wiz.codeFile || wiz.codeFile.name !== CODE_SAMPLE.name) return;
    wiz.codeFile = Object.assign({}, CODE_SAMPLE, {
      state: 'ok',
      checks: CHECKS.map(k => ({ k, ok: true, label: k === 'limits' ? `Within the size limits: ${plural(CODE_SAMPLE.files, 'file')}, ${fmtSize(CODE_SAMPLE.unpacked)} unpacked` : CHECK_LABEL[k] }))
    });
    paintCodeFile(); paintFoot();
  }, 700);
}

const zipInput = Object.assign(document.createElement('input'), { type: 'file', accept: '.zip,application/zip', hidden: true });
zipInput.id = 'codeInput';
host.appendChild(zipInput);
zipInput.addEventListener('change', () => {
  const f = zipInput.files && zipInput.files[0];
  if (f) takeBundle(f);
  zipInput.value = '';
});
$('codeDrop').addEventListener('click', () => zipInput.click());
$('codeSample').addEventListener('click', takeSample);
$('codeFileX').addEventListener('click', () => { wiz.codeFile = null; paintCodeFile(); paintFoot(); });
$('codeSum').addEventListener('click', () => { wiz.chkOpen = !wiz.chkOpen; paintCodeFile(); });
$('codeStarter').addEventListener('click', () => {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(storedZip(STARTER)), download: 'agent-starter.zip' });
  host.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Downloaded agent-starter.zip. Fill in agent.py and manifest.yaml, then upload it here.');
});
['dragover', 'dragleave', 'drop'].forEach(type =>
  $('codeDrop').addEventListener(type, e => {
    e.preventDefault();
    $('codeDrop').classList.toggle('is-over', type === 'dragover');
    if (type !== 'drop') return;
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) takeBundle(f);
  }));

/* ── Configuration ──
   Names are written the way the code reads them, so they are typed in
   capitals; a secret is never typed at all, only pointed at. */
const SECRET_FROM = () => INTEGRATIONS.filter(i => i.auth && i.auth !== 'None');
function cfgRow(kind, r, i) {
  const sec = kind === 'sec';
  return `<div class="rw-cfg__row" data-kind="${kind}" data-i="${i}">
    <span class="cq-control rw-cfg__name"><input data-f="name" value="${esc(r.name)}" placeholder="${sec ? 'API_KEY' : 'NAME'}" spellcheck="false" autocomplete="off" aria-label="${sec ? 'Secret' : 'Variable'} name" /></span>
    ${sec
      ? `<span class="cq-control rw-cfg__val"><select data-f="from" class="${r.from ? '' : 'is-empty'}" aria-label="Copy it from">
          <option value="">Copy from an integration…</option>
          ${SECRET_FROM().map(x => `<option value="${esc(x.id)}"${x.id === r.from ? ' selected' : ''}>${esc(x.name)} · ${esc(x.auth)}</option>`).join('')}
        </select>${ic('ic-pp_chevron', 16)}</span>`
      : `<span class="cq-control rw-cfg__val"><input data-f="value" value="${esc(r.value)}" placeholder="Value" spellcheck="false" autocomplete="off" aria-label="Value" /></span>`}
    <button class="cq-icon-btn cq-icon-btn--sm" data-cfgx type="button" aria-label="Remove" title="Remove">${ic('i-x', 14)}</button>
    <span class="rw-cfg__err cq-caption-reg" hidden></span>
  </div>`;
}
function paintCfg() {
  $('codeEnvRows').innerHTML = wiz.env.map((r, i) => cfgRow('env', r, i)).join('');
  $('codeSecRows').innerHTML = wiz.sec.map((r, i) => cfgRow('sec', r, i)).join('');
  paintCfgErr();
}
function cfgErrors() {
  const out = {}, seen = {};
  [['env', wiz.env], ['sec', wiz.sec]].forEach(([k, rows]) => rows.forEach((r, i) => {
    const key = `${k}:${i}`, n = r.name.trim();
    if (!n && !(k === 'env' ? r.value.trim() : r.from)) return;
    if (!n) out[key] = { msg: 'Give it a name.', at: 'name' };
    else if (!/^[A-Z_][A-Z0-9_]*$/.test(n)) out[key] = { msg: 'Start with a letter or underscore, like API_KEY.', at: 'name' };
    else if (/^COGENTIQ_/.test(n)) out[key] = { msg: 'Names starting with COGENTIQ_ are kept for the platform.', at: 'name' };
    else if (seen[n]) out[key] = { msg: `${n} is already set above.`, at: 'name' };
    else if (k === 'sec' && !r.from) out[key] = { msg: 'Choose the integration to copy it from.', at: 'val' };
    if (n) seen[n] = true;
  }));
  return out;
}
function paintCfgErr() {
  const errs = cfgErrors();
  host.querySelectorAll('.rw-cfg__row').forEach(row => {
    const e = errs[`${row.dataset.kind}:${row.dataset.i}`], el = row.querySelector('.rw-cfg__err');
    row.classList.toggle('is-bad', !!e && e.at === 'name');
    row.classList.toggle('is-bad-val', !!e && e.at === 'val');
    el.hidden = !e; el.textContent = e ? e.msg : '';
  });
}
const cfgProblem = () => { const e = Object.values(cfgErrors())[0]; return e ? e.msg : ''; };
const cfgList = kind => wiz[kind].filter(r => r.name.trim());
$('codeCfg').addEventListener('input', e => {
  const row = e.target.closest('.rw-cfg__row'); if (!row) return;
  const r = wiz[row.dataset.kind][+row.dataset.i], f = e.target.dataset.f;
  if (f === 'name') {
    /* Capitals as you type: what the code reads is API_KEY, not api key. */
    const at = e.target.selectionStart, v = e.target.value.toUpperCase().replace(/[\s-]/g, '_');
    if (v !== e.target.value) { e.target.value = v; e.target.setSelectionRange(at, at); }
    r.name = v;
  } else if (f === 'value') r.value = e.target.value;
  paintCfgErr(); paintFoot();
});
$('codeCfg').addEventListener('change', e => {
  if (e.target.dataset.f !== 'from') return;
  const row = e.target.closest('.rw-cfg__row');
  wiz.sec[+row.dataset.i].from = e.target.value;
  e.target.classList.toggle('is-empty', !e.target.value);
  paintCfgErr(); paintFoot();
});
$('codeCfg').addEventListener('click', e => {
  const x = e.target.closest('[data-cfgx]'); if (!x) return;
  const row = x.closest('.rw-cfg__row');
  wiz[row.dataset.kind].splice(+row.dataset.i, 1);
  paintCfg(); paintFoot();
});
[['codeEnvAdd', 'env', { name: '', value: '' }], ['codeSecAdd', 'sec', { name: '', from: '' }]].forEach(([id, kind, blank]) =>
  $(id).addEventListener('click', () => {
    wiz[kind].push(Object.assign({}, blank));
    paintCfg(); paintFoot();
    const rows = $(kind === 'env' ? 'codeEnvRows' : 'codeSecRows').querySelectorAll('.rw-cfg__row');
    rows[rows.length - 1].querySelector('input').focus();
  }));

/* ── View files ──
   The list comes from the zip's directory; a file is unpacked the first
   time it is opened and kept for the rest of the visit. */
const bun = { sel: null, cache: {}, text: '' };
const TEXTY = /\.(py|pyi|md|ya?ml|txt|json|toml|cfg|ini|csv|tsv|html?|js|ts|css|sql|sh|xml|rst|env)$|(^|\/)(Dockerfile[^/]*|README[^/]*|LICENSE[^/]*|\.[^/]+)$/i;
const LANG = p => /\.py$/i.test(p) ? 'Python' : /\.ya?ml$/i.test(p) ? 'YAML' : /\.md$/i.test(p) ? 'Markdown' : /\.json$/i.test(p) ? 'JSON' : 'Text';
const PY_RX = /(#.*$)|("{3}[\s\S]*?"{3}|'{3}[\s\S]*?'{3}|[rbfu]?"(?:[^"\\]|\\.)*"|[rbfu]?'(?:[^'\\]|\\.)*')|\b(def|class|return|if|elif|else|for|while|in|not|and|or|import|from|as|with|try|except|finally|raise|None|True|False|self|lambda|yield|pass|break|continue|is|async|await)\b|\b(\d+(?:\.\d+)?)\b/g;
const YAML_RX = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(true|false|null)\b|\b(\d+(?:\.\d+)?)\b|((?<=^\s*(?:-\s+)?)[\w.-]+(?=\s*:))/g;
function hl(line, rx) {
  if (!rx) return esc(line);
  let out = '', last = 0, m;
  rx.lastIndex = 0;
  while ((m = rx.exec(line))) {
    if (!m[0]) { rx.lastIndex++; continue; }
    out += esc(line.slice(last, m.index)) + `<span class="rw-tk-${m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'n' : 'y'}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(line.slice(last));
}
const bunPaths = () => { const f = wiz.codeFile; return f.contents ? Object.keys(f.contents) : f.entries.filter(e => !e.name.endsWith('/')).map(e => e.name); };
async function bunText(p) {
  const f = wiz.codeFile;
  if (f.contents) return f.contents[p];
  if (p in bun.cache) return bun.cache[p];
  const e = f.entries.find(x => x.name === p);
  if (!TEXTY.test(p)) return (bun.cache[p] = { binary: true });
  if (e.usize > 512 * 1024) return (bun.cache[p] = { big: e.usize });
  try { return (bun.cache[p] = await zipText(f.buf, e)); } catch (err) { return (bun.cache[p] = { err: err.message }); }
}
function paintBunTree() {
  const tree = {};
  bunPaths().forEach(p => {
    const parts = p.split('/'); let n = tree;
    for (let i = 0; i < parts.length - 1; i++) { n.dirs = n.dirs || {}; n = n.dirs[parts[i]] = n.dirs[parts[i]] || {}; }
    (n.files = n.files || []).push(p);
  });
  const out = [];
  (function walk(n, d) {
    Object.keys(n.dirs || {}).sort().forEach(k => {
      out.push(`<div class="rw-bt rw-bt--dir" style="--d:${d}">${ic('i-folder', 16)}<span>${esc(k)}</span></div>`);
      walk(n.dirs[k], d + 1);
    });
    (n.files || []).sort().forEach(p => out.push(`<button class="rw-bt${p === bun.sel ? ' is-on' : ''}" style="--d:${d}" data-bp="${esc(p)}" type="button"${p === bun.sel ? ' aria-current="true"' : ''}>${ic(/\.py$/i.test(p) ? 'i-code' : 'i-doc', 16)}<span>${esc(p.split('/').pop())}</span></button>`));
  })(tree, 0);
  $('bunTree').innerHTML = out.join('');
}
async function paintBunFile() {
  const p = bun.sel, lang = LANG(p);
  $('bunPath').textContent = p;
  $('bunLang').textContent = lang;
  $('bunCopy').hidden = true;
  $('bunCode').innerHTML = '<div class="rw-bun__msg cq-caption-reg">Opening…</div>';
  const t = await bunText(p);
  if (bun.sel !== p) return;
  if (typeof t !== 'string') {
    $('bunCode').innerHTML = `<div class="rw-bun__msg cq-caption-reg">${t && t.big ? `Too large to preview here (${fmtSize(t.big)}).`
      : t && t.err ? esc(t.err) : 'Not a text file, so there is nothing to preview.'}</div>`;
    return;
  }
  if (!t) { $('bunCode').innerHTML = '<div class="rw-bun__msg cq-caption-reg">This file is empty.</div>'; return; }
  bun.text = t;
  $('bunCopy').hidden = false;
  const rx = lang === 'Python' ? PY_RX : lang === 'YAML' ? YAML_RX : null;
  let doc = false;
  $('bunCode').innerHTML = `<div class="rw-code">${t.replace(/\n$/, '').split('\n').map((l, i) => {
    /* A docstring that spans lines is coloured as one string. */
    const q = rx === PY_RX ? (l.match(/"{3}|'{3}/g) || []).length : 0;
    let h;
    if (doc) { h = `<span class="rw-tk-s">${esc(l)}</span>`; if (q % 2) doc = false; }
    else if (q % 2) { h = `<span class="rw-tk-s">${esc(l)}</span>`; doc = true; }
    else h = hl(l, rx);
    return `<div class="rw-ln"><span class="rw-ln__n">${i + 1}</span><span class="rw-ln__t">${h || ' '}</span></div>`;
  }).join('')}</div>`;
  $('bunCode').scrollTop = 0;
}
function openBun() {
  const f = wiz.codeFile; if (!f) return;
  bun.cache = {};
  const ps = bunPaths();
  bun.sel = [f.root + 'agent.py', f.root + 'manifest.yaml'].find(p => ps.includes(p)) || ps.slice().sort()[0];
  $('bunTitle').textContent = f.name;
  $('bunMeta').textContent = `${plural(ps.length, 'file')}${f.unpacked ? ` · ${fmtSize(f.unpacked)}` : ''}`;
  paintBunTree(); paintBunFile();
  $('bunScrim').classList.add('is-open');
  setTimeout(() => { const b = $('bunTree').querySelector('.is-on'); b && b.focus(); }, 40);
}
const closeBun = () => { $('bunScrim').classList.remove('is-open'); $('codeView').focus(); };
$('codeView').addEventListener('click', openBun);
$('bunX').addEventListener('click', closeBun);
$('bunScrim').addEventListener('click', e => { if (e.target === $('bunScrim')) closeBun(); });
$('bunTree').addEventListener('click', e => {
  const b = e.target.closest('[data-bp]'); if (!b) return;
  bun.sel = b.dataset.bp; paintBunTree(); paintBunFile();
  const on = $('bunTree').querySelector('.is-on'); on && on.focus();
});
$('bunTree').addEventListener('keydown', e => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const bs = [...$('bunTree').querySelectorAll('[data-bp]')], i = bs.indexOf(document.activeElement);
  const next = bs[Math.max(0, Math.min(bs.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
  if (!next) return;
  e.preventDefault(); next.click();
});
$('bunCopy').addEventListener('click', async () => {
  const btn = $('bunCopy');
  try { await navigator.clipboard.writeText(bun.text); btn.textContent = 'Copied'; }
  catch { btn.textContent = 'Press ⌘C'; }
  setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
});

const codeOK = () => !!wiz.codeFile && wiz.codeFile.state === 'ok';
function codeHint() {
  const f = wiz.codeFile;
  if (!f) return 'Upload a .zip with agent.py and manifest.yaml.';
  if (f.state === 'checking') return 'Wait for the bundle check to finish.';
  if (f.state === 'bad') return 'Fix what the check found, then upload the bundle again.';
  const c = cfgProblem();
  return c ? `Configuration: ${c}` : '';
}
/* The agent card uploaded code gets: built from manifest.yaml. No address,
   because a hosted agent is reachable inside Cogentiq only, and no auth of
   its own: callers sign in to Cogentiq. */
function cardFromBundle() {
  const f = wiz.codeFile, id = (f && f.identity) || {};
  return {
    name: id.name || $('wizName').value.trim() || 'Untitled agent',
    description: id.description || $('wizDesc').value.trim(),
    version: String(id.version || '1.0.0'),
    provider: { organization: 'Cogentiq hosted runtime' },
    capabilities: { streaming: false, pushNotifications: false },
    defaultInputModes: ['text/plain'],
    defaultOutputModes: ['text/plain'],
    skills: (id.skills || []).map(k => Object.assign({ id: k.id, name: k.name, description: k.description || '' },
      k.examples ? { examples: k.examples } : {}, k.tags ? { tags: k.tags } : {}))
  };
}
function paintFoot() {
  $('wizNext').setAttribute('aria-disabled', String(!stepOK()));
  $('wizHint').textContent = stepHint();
}

'''

DRAFT_OLD_START = '  /* One agent for the whole document, with a skill per operation'
DRAFT_NEW = r'''  /* Uploaded code: one agent, named and described by its manifest, with
     the settings it reads. Cogentiq hosts it, so it has no address. */
  const f = wiz.codeFile, id = (f && f.identity) || {};
  return Object.assign(base, {
    conn: 'code',
    desc: desc || id.description || '',
    endpoint: '',
    server: 'Cogentiq hosted runtime',
    auth: 'Cogentiq sign-in',
    cards: [id.name || name],
    agentSkills: (id.skills || []).map(k => k.id),
    bundle: f ? f.name : '',
    files: f ? f.files : 0,
    env: cfgList('env').map(r => r.name.trim()),
    secrets: cfgList('sec').map(r => { const i = INTEGRATIONS.find(x => x.id === r.from); return `${r.name.trim()} ← ${i ? i.name : '—'}`; })
  });
}
'''

REVIEW_OLD = '''  } else {
    rows.push(kv('Protocol', 'REST via managed adapter'));
    rows.push(kv('Served from', esc(a.server)));
    rows.push(kv('API document', esc(wiz.restFile ? wiz.restFile.name : '—')));
  }
  rows.push(kv('Endpoint', `<span class="rw-mono">${esc(a.endpoint || '—')}</span>`));
  if (a.reqPath) rows.push(kv('Request', `<span class="rw-mono">${esc(a.reqMethod)} ${esc(a.reqPath)}</span>`));
  rows.push(kv('Auth', esc(a.auth)));'''
REVIEW_NEW = '''  } else {
    const list = xs => xs.length ? xs.map(x => `<span class="rw-mono">${esc(x)}</span>`).join(', ') : 'None';
    rows.push(kv('Protocol', 'Your code, hosted by Cogentiq'));
    rows.push(kv('Bundle', `<span class="rw-mono">${esc(a.bundle || '—')}</span> · ${plural(a.files || 0, 'file')}`));
    rows.push(kv('Runtime', 'Cogentiq sandbox, with the platform’s libraries'));
    rows.push(kv('Reachable from', 'Inside Cogentiq only, with no public address'));
    rows.push(kv('Environment', list(a.env || [])));
    rows.push(kv('Secrets', list(a.secrets || [])));
    rows.push(kv('After registering', 'Cogentiq builds it (a few minutes), then starts it'));
  }
  if (a.conn !== 'code') {
    rows.push(kv('Endpoint', `<span class="rw-mono">${esc(a.endpoint || '—')}</span>`));
    if (a.reqPath) rows.push(kv('Request', `<span class="rw-mono">${esc(a.reqMethod)} ${esc(a.reqPath)}</span>`));
    rows.push(kv('Auth', esc(a.auth)));
  }'''


def build():
    s = open(BASE, encoding='utf-8').read()
    i = s.index('const CSS = ') + len('const CSS = ')
    j = s.index('";\n', i) + 1
    css = json.loads(s[i:j])
    k = s.index('const HTML = ') + len('const HTML = ')
    m = s.index('";\n', k) + 1
    html = json.loads(s[k:m])
    code = s[m:]

    # html
    html = rep(html, '  <symbol id="raw-i-x" viewBox', ICONS + '  <symbol id="raw-i-x" viewBox', what='icons')
    html = rep(html, CHOICE_OLD, CHOICE_NEW, what='choice')
    html = cut(html, '<!-- ── A plain API ──', '<!-- ── Connect it directly ──', CODE_HTML, what='rest pane')
    for a, b in CMP:
        html = rep(html, a, b, what='cmp ' + a[:30])
    html = rep(html, '<!-- ── New integration ──', BUN_HTML.lstrip('\n') + '\n<!-- ── New integration ──', what='bun')
    assert 'plain API' not in html.replace('plain REST', ''), 'plain API left in html'

    # css
    css = css + CSS_ADD

    # code
    code = rep(code, "cardAuth: 'bearer', csOpen: false, restFile: null, restOk: false",
               "cardAuth: 'bearer', csOpen: false, codeFile: null, chkOpen: false, env: [], sec: []", n=2, what='state')
    code = rep(code, '  paintRestFile();\n  paintCardAuth();', '  paintCodeFile();\n  paintCfg();\n  paintCardAuth();', what='open')
    code = rep(code, "  if ($('intScrim').classList.contains('is-open')) return closeInt();",
               "  if ($('bunScrim').classList.contains('is-open')) return closeBun();\n  if ($('intScrim').classList.contains('is-open')) return closeInt();", what='esc')
    code = cut(code, '/* ── The API document ──', '/* ── The agent this wizard would create', CODE_JS, what='rest js')
    i = code.index(DRAFT_OLD_START)
    j = code.index("    agentSkills: REST_OPS.map(o => o.skill)\n  });\n}\n", i) + len("    agentSkills: REST_OPS.map(o => o.skill)\n  });\n}\n")
    code = code[:i] + DRAFT_NEW + code[j:]
    i = code.index("  return {\n    name: $('wizName').value.trim() || 'Untitled agent',")
    j = code.index('/* Colours the values by type.')
    code = code[:i] + '  return cardFromBundle();\n}\n\n' + code[j:]
    code = rep(code, REVIEW_OLD, REVIEW_NEW, what='review rows')
    code = rep(code, ": `Generated by the managed adapter from <b>${esc(wiz.restFile ? wiz.restFile.name : 'the uploaded document')}</b>`",
               ": `Built from <b>manifest.yaml</b> in ${esc(a.bundle || 'the bundle')}. It has no address: only agents inside Cogentiq read it`",
               what='json src')
    code = rep(code, '    return wiz.restOk;\n', "    return codeOK() && !cfgProblem();\n", what='stepOK')
    code = rep(code, "    if (!wiz.restFile) return 'Upload the API document that describes this service.';\n"
                     "    return wiz.restOk ? '' : 'Wait for the document to finish validating.';\n",
               '    return codeHint();\n', what='hint')
    code = rep(code, 'paintIntegs(); paintRestFile(); }', 'paintIntegs(); paintCodeFile(); }', what='paint')
    for gone in ('restFile', 'restOk', 'restDrop', 'specInput'):
        assert gone not in code, gone

    out = s[:i0(s)] + json.dumps(css, ensure_ascii=False) + ';\n  const HTML = ' + json.dumps(html, ensure_ascii=False) + code
    open(OUT, 'w', encoding='utf-8').write(out)
    print('wrote', OUT, len(out))


def i0(s):
    return s.index('const CSS = ') + len('const CSS = ')


if __name__ == '__main__':
    build()
