/* Publishing from the artifact's own screen. The ⋯ on an agent or
   automation card (and row) offers Edit as new version, Duplicate and
   Share to marketplace. Publishing opens the same form as the
   Marketplace's publish flow, with this artifact already chosen: the name
   and description come from it, the publisher adds About, Industry and
   Domain and decides which details go along. Submitting sends it for
   review; the request is tracked under Requests › Publishing to
   Marketplace on this page. */
(function () {
  var PAGE = typeof AUTOS !== 'undefined' ? 'automation' : (typeof AGENTS !== 'undefined' ? 'agent' : null);
  if (!PAGE) return;
  var inShell = window.parent !== window;
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var say = function (m, act) { if (window.mkwsSay) window.mkwsSay(m, act); };

  /* ── Details per resource, as the Marketplace's publish dialog has them ── */
  var SETS = {
    agent: 'agent_goal agent_backstory task_description expected_output llm_model tools_list guardrails_list max_iter',
    apiTool: 'connection_id connection_payload pydantic_output_schema',
    customTool: 'tool_class_name custom_tool_code requirements_text custom_variables',
    modelInt: 'model custom_llm_provider api_key base_url api_version',
    apiInt: 'endpoint auth_type request_method bearer_token timeout',
    skill: 'skill_name skill_description management_tag adls_directory',
    guardrail: 'guardrail_name guardrail_type guardrail_desc guardrail_content attached_tool'
  };
  var WHY = {};
  [['Secret', 'api_key password username bearer_token client_secret client_id tenant_id sas_token access_token custom_variables access_key_id secret_access_key'],
   ['Link', 'endpoint base_url account_url site_id drive_id adls_directory document_path connection_id connection_payload llm_connection_id bucket_name bucket_url'],
   ['Data', 'files knowledge_base']].forEach(function (p) { p[1].split(' ').forEach(function (k) { WHY[k] = p[0]; }); });
  var WORDS = { llm: 'LLM', id: 'ID', url: 'URL', api: 'API', iter: 'iterations', adls: 'ADLS', pydantic: 'Pydantic', desc: 'description' };
  var LABEL = { adls_directory: 'Skill files', pydantic_output_schema: 'Output schema', custom_llm_provider: 'Provider',
    connection_id: 'Connection', connection_payload: 'Connection payload', max_iter: 'Max iterations', llm_model: 'LLM model' };
  function label(k) { if (LABEL[k]) return LABEL[k]; var s = k.split('_').map(function (w) { return WORDS[w] || w; }).join(' '); return s[0].toUpperCase() + s.slice(1); }
  function res(rk, id, name, type, set, extra) {
    var r = { rk: rk, id: id, name: name, type: type, set: set, fields: SETS[set].split(' ').map(function (k) { return { k: k, label: label(k), why: WHY[k] || '' }; }) };
    for (var x in (extra || {})) r[x] = extra[x];
    return r;
  }
  var PROVIDER = function (m) { m = String(m || '').toLowerCase(); return /gpt|openai|o1|o3/.test(m) ? 'OpenAI' : /claude|haiku|sonnet|opus/.test(m) ? 'Anthropic' : /gemini/.test(m) ? 'Google' : /mistral/.test(m) ? 'Mistral AI' : /llama/.test(m) ? 'Meta' : 'Model provider'; };

  /* The integration (connection) an agent's tool runs on. Custom code tools have none. */
  var TOOL_INT = [
    [/form recognizer|ocr/i, 'Azure AI Document Intelligence', 'API integration'],
    [/salesforce|account lookup|crm/i, 'Salesforce', 'CRM integration'],
    [/inventory|purchase order|supplier|vendor|ledger|price list/i, 'SAP S/4HANA', 'ERP integration'],
    [/ticket/i, 'ServiceNow', 'API integration'],
    [/inbox|mail/i, 'Outlook mailbox', 'Messaging integration'],
    [/log search|trace/i, 'Datadog', 'Observability integration'],
    [/knowledge base/i, 'Confluence', 'Data integration'],
    [/document|file|clause|redline|dataset/i, 'SharePoint', 'Data integration'],
    [/http|json|schema|api/i, 'REST API connection', 'API integration']
  ];
  function toolIntegration(t) {
    if (/forecast|custom/i.test(t)) return null;
    for (var i = 0; i < TOOL_INT.length; i++) if (TOOL_INT[i][0].test(t)) return TOOL_INT[i].slice(1);
    return [t + ' connection', 'API integration'];
  }

  /* What goes up with each artifact, read off the artifact itself. */
  function resourcesOf(a) {
    var out = [];
    if (PAGE === 'agent') {
      out.push(res('agents', 'self', a.name, 'Standalone agent', 'agent'));
      var ints = {};
      (a.tools || []).forEach(function (t, i) {
        var ig = toolIntegration(t);
        out.push(res('tools', 't' + i, t, ig ? 'API tool' : 'Custom tool', ig ? 'apiTool' : 'customTool', ig ? { on: ig[0] } : null));
        if (!ig) return;
        if (ints[ig[0]]) { ints[ig[0]].used += ', ' + t; return; }
        out.push(ints[ig[0]] = res('integrations', 'i' + i, ig[0], ig[1], 'apiInt', { used: t }));
      });
      (a.skills || []).forEach(function (t, i) { out.push(res('skills', 's' + i, t, 'Skill', 'skill')); });
      (a.guards || []).forEach(function (t, i) { out.push(res('guardrails', 'g' + i, t, 'Guardrail', 'guardrail')); });
      if (a.model && a.model !== '—') out.push(res('models', 'm1', a.model, 'Model integration · ' + PROVIDER(a.model), 'modelInt'));
    } else {
      var seen = {};
      /* Steps that reach outside the automation run on an integration. */
      var INTEG = { email: 'API integration', webhook: 'Webhook integration', notify: 'Messaging integration', sync: 'API integration', data: 'Data integration', action: 'API integration', trigger: 'Event integration' };
      (a.steps || []).forEach(function (s, i) {
        var key = s.k + ':' + (s.s || s.l);
        if (seen[key]) return; seen[key] = 1;
        if (s.k === 'agent') out.push(res('agents', 'a' + i, s.l, 'Standalone agent', 'agent'));
        else if (s.k === 'tool' || s.k === 'doc') out.push(res('tools', 't' + i, s.l, s.k === 'doc' ? 'Doc extractor tool' : 'API tool', 'apiTool', { on: s.s }));
        else if (s.k === 'model') out.push(res('models', 'm' + i, s.s, 'Model integration · ' + PROVIDER(s.s), 'modelInt', { used: s.l }));
        else if (INTEG[s.k]) out.push(res('integrations', 'i' + i, (!s.s || /\d/.test(s.s)) ? s.l : s.s, INTEG[s.k], 'apiInt', { used: s.l }));
        else if (s.k === 'checkpoint' || s.k === 'guard') out.push(res('guardrails', 'c' + i, s.l, s.k === 'guard' ? 'Guardrail' : 'Human checkpoint', 'guardrail'));
      });
    }
    return out;
  }

  var WORKSPACES = ['Marketing', 'Design systems', 'Customer success', 'Data platform', 'Sales'];
  var INDUSTRIES = ['Banking & Financial Services', 'Insurance', 'Healthcare & Life Sciences', 'Retail & CPG', 'Manufacturing', 'Technology, Media & Telecom', 'Cross-industry'];
  var FUNCTIONS = ['Marketing', 'Sales', 'Finance', 'Human Resources', 'Operations', 'Customer Service', 'IT'];
  var TABS = [['agents', 'Agents'], ['tools', 'Tools'], ['integrations', 'Integrations'], ['models', 'Models'], ['skills', 'Skills'], ['guardrails', 'Guardrails']];
  var IC = {
    search: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7.25" cy="7.25" r="4.75" stroke="currentColor" stroke-width="1.5"/><path d="m10.75 10.75 3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    back: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12 4.5 6.5 10l5.5 5.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 7.5 5 5 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3.25" y="7" width="9.5" height="6.5" rx="1.5" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    warn: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.75 14.75 13.5H1.25L8 1.75Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 6.25v3.25" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="8" cy="11.4" r=".8" fill="currentColor"/></svg>',
    edit: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.5 3.5l3 3M3 13l.6-2.7 7.3-7.3a1.4 1.4 0 0 1 2 2l-7.3 7.3L3 13Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    dup: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.3"/><path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" stroke="currentColor" stroke-width="1.3"/></svg>',
    store: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 6.5V13a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V6.5M1.75 3.5l1-1.75h10.5l1 1.75v1a2 2 0 0 1-4 0 2 2 0 0 1-4.25 0 2 2 0 0 1-4.25 0v-1Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M6.5 14v-3.5h3V14" stroke="currentColor" stroke-width="1.3"/></svg>',
    share: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="4" cy="8" r="2" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="3.5" r="2" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12.5" r="2" stroke="currentColor" stroke-width="1.3"/><path d="m5.8 7 4.4-2.5M5.8 9l4.4 2.5" stroke="currentColor" stroke-width="1.3"/></svg>',
    agent: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="5" width="10" height="8" rx="2" stroke="currentColor" stroke-width="1.3"/><path d="M8 2.5V5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="6" cy="9" r=".9" fill="currentColor"/><circle cx="10" cy="9" r=".9" fill="currentColor"/></svg>',
    flow: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9 1.75 3.5 9H8l-1 5.25L12.5 7H8l1-5.25Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    tool: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.8 2.2a3.3 3.3 0 0 0-3.9 4.4L2.3 10.2a1.3 1.3 0 0 0 1.8 1.8l3.6-3.6a3.3 3.3 0 0 0 4.4-3.9l-2 2-1.6-.5-.5-1.6 2-2Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    plug: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 2v3M10 2v3M4.5 5h7v2.5a3.5 3.5 0 0 1-7 0V5ZM8 11v3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    brain: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.3"/><path d="M8 2.5v11M2.5 8h11" stroke="currentColor" stroke-width="1.1" opacity=".6"/></svg>',
    skill: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m8 2 1.7 3.6 3.8.5-2.8 2.6.7 3.8L8 10.7l-3.4 1.8.7-3.8-2.8-2.6 3.8-.5L8 2Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    guard: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.75 13 3.5v4c0 3-2.2 5.4-5 6.75C5.2 12.9 3 10.5 3 7.5v-4L8 1.75Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>'
  };
  var RK_IC = { agents: IC.agent, tools: IC.tool, integrations: IC.plug, models: IC.brain, skills: IC.skill, guardrails: IC.guard };

  var css = document.createElement('style');
  css.textContent = [
    ':root{--cqp-warn-bg:#241101;--cqp-warn-edge:#502500;--cqp-warn-fg:#ffc470}',
    ':root[data-mode="light"]{--cqp-warn-bg:#fff4e5;--cqp-warn-edge:#fcd19c;--cqp-warn-fg:#ce7012}',
    /* the card menu */
    '.cqp-cm{position:fixed;z-index:260;min-width:220px;padding:4px;border-radius:10px;background:var(--backgrounds-page-bg-2);border:1px solid var(--strokes-card-default);box-shadow:0 8px 24px rgba(0,0,0,.28);display:flex;flex-direction:column}',
    '.cqp-cm[hidden]{display:none}',
    '.cqp-cm button{display:flex;align-items:center;gap:8px;height:34px;padding:0 10px;border:0;border-radius:6px;background:none;cursor:pointer;text-align:left;color:var(--text-primary);font:400 14px/20px var(--font-geist);letter-spacing:-.4px;white-space:nowrap}',
    '.cqp-cm button svg{flex:none;color:var(--text-secondary)}',
    '.cqp-cm button:hover,.cqp-cm button:focus-visible{background:var(--backgrounds-card-bg-4);outline:none}',
    '.cqp-cm hr{border:0;border-top:1px solid var(--strokes-card-default);margin:4px 2px}',
    '.cqp-cm .is-pub svg{color:var(--text-coloured-blue)}',
    /* the dialog */
    '.cqp{position:fixed;inset:0;z-index:290;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(18,18,18,.7);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}',
    '.cqp[hidden]{display:none}',
    '.cqp-dlg{width:min(640px,100%);height:min(760px,calc(100vh - 48px));display:flex;flex-direction:column;background:var(--backgrounds-page-bg-2);border:1px solid var(--strokes-card-default);border-radius:12px;box-shadow:0 4px 12px rgba(33,33,33,.16);color:var(--text-primary);font-family:var(--font-geist)}',
    '.cqp-dlg[hidden]{display:none}',
    '.cqp-dlg button{font-family:inherit}',
    '.cqp-hdr{flex:none;display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--strokes-card-default)}',
    '.cqp-hdr h2{flex:1 1 auto;margin:0;font:500 16px/24px var(--font-geist);letter-spacing:-.64px}',
    '.cqp-x{width:28px;height:28px;border-radius:6px;border:0;background:none;cursor:pointer;color:var(--text-secondary);display:inline-flex;align-items:center;justify-content:center}',
    '.cqp-x:hover{background:var(--backgrounds-card-bg-4);color:var(--text-primary)}',
    '.cqp-body{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:16px;padding:16px 24px}',
    '.cqp-ftr{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 16px;border-top:1px solid var(--strokes-card-default)}',
    '.cqp-acts{display:flex;gap:12px;margin-left:auto}',
    '.cqp-btn{height:36px;padding:0 12px;border-radius:8px;border:0;cursor:pointer;font:500 14px/20px var(--font-geist);letter-spacing:-.56px;white-space:nowrap}',
    '.cqp-btn--tonal{background:var(--backgrounds-button-tonal-2);color:var(--text-button-tonal-2)}',
    '.cqp-btn--primary{background:var(--backgrounds-button-primary);color:#fff}',
    '.cqp-link{border:0;background:none;padding:0;cursor:pointer;color:var(--text-coloured-blue);font:500 12px/16px var(--font-geist)}',
    '.cqp-link:hover{text-decoration:underline}',
    '.cqp-hint{margin:0;color:var(--text-teritiary);font:400 12px/16px var(--font-geist);letter-spacing:-.24px}',
    '.cqp-art{display:flex;align-items:center;gap:12px}',
    '.cqp-art .t{display:block;font:500 14px/20px var(--font-geist)}',
    '.cqp-art .s{color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}',
    '.cqp-tile{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;color:#fff;background:linear-gradient(135deg,#0d99ff,#7b61ff)}',
    '.cqp-tile--automation{background:linear-gradient(135deg,#14ae5c,#0d99ff)}',
    '.cqp-tile svg{width:22px;height:22px}',
    '.cqp-f{position:relative;display:flex;flex-direction:column;gap:4px;min-width:0}',
    '.cqp-f__l{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font:400 14px/20px var(--font-geist);letter-spacing:-.56px}',
    '.cqp-f__l .req{color:var(--text-coloured-red,#dc3412)}',
    '.cqp-in{width:100%;box-sizing:border-box;padding:12px;border-radius:8px;background:var(--backgrounds-type-default-bg-1,var(--backgrounds-card-bg-2));border:1px solid var(--strokes-type-default,var(--strokes-card-default));color:var(--text-primary);font:400 14px/20px var(--font-geist);letter-spacing:-.56px;outline:none}',
    '.cqp-in::placeholder{color:var(--text-teritiary);opacity:1}',
    '.cqp-in:focus{border-color:var(--strokes-card-selected,#0d99ff)}',
    'textarea.cqp-in{height:120px;resize:none;display:block}',
    '.cqp-in.is-locked{background:var(--backgrounds-card-bg-5,var(--backgrounds-card-bg-4));border-color:var(--strokes-line-3,var(--strokes-card-default));color:var(--text-button-tonal-2);padding-right:36px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.cqp-lockwrap{position:relative}',
    '.cqp-lock{position:absolute;right:12px;top:50%;transform:translateY(-50%);color:var(--text-teritiary);pointer-events:none;display:inline-flex}',
    '.cqp-f.has-error .cqp-in{border-color:var(--text-coloured-red,#dc3412)}',
    '.cqp-row{display:flex;gap:16px}',
    '.cqp-ex{position:fixed;z-index:300;color:var(--text-primary);font-family:var(--font-geist);display:flex;flex-direction:column;border-radius:12px;background:var(--backgrounds-page-bg-2);border:1px solid var(--strokes-card-selected,#0d99ff);box-shadow:0 14px 40px rgba(0,0,0,.45)}',
    '.cqp-ex::before{content:"";position:absolute;top:-6px;right:28px;width:10px;height:10px;transform:rotate(45deg);background:var(--backgrounds-page-bg-2);border-left:1px solid var(--strokes-card-selected,#0d99ff);border-top:1px solid var(--strokes-card-selected,#0d99ff)}',
    '.cqp-ex.is-up::before{top:auto;bottom:-6px;transform:rotate(225deg)}',
    '.cqp-ex__h{display:flex;align-items:center;gap:8px;padding:10px 10px 4px 14px}',
    '.cqp-ex__h b{flex:1 1 auto;font:500 14px/20px var(--font-geist)}',
    '.cqp-ex__lede{margin:0;padding:0 14px 8px;color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}',
    '.cqp-ex__b{max-height:260px;overflow-y:auto;padding:0 14px;display:flex;flex-direction:column;gap:10px}',
    '.cqp-ex__sec span{display:block;color:var(--text-coloured-blue);font:500 12px/16px var(--font-geist)}',
    '.cqp-ex__sec p{margin:2px 0 0;color:var(--text-primary);font:400 13px/19px var(--font-geist)}',
    '.cqp-ex__f{display:flex;justify-content:flex-end;gap:8px;padding:10px 14px 12px;border-top:1px solid var(--strokes-line-3);margin-top:10px}',
    '.cqp-menu.cqp-menu--down{bottom:auto;top:calc(100% + 4px)}',
    '.cqp-dest{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.cqp-opt{position:relative;display:grid;grid-template-columns:auto 1fr;column-gap:10px;row-gap:6px;align-items:center;padding:12px 40px 12px 12px;border-radius:12px;border:1px solid var(--strokes-card-default);background:var(--backgrounds-card-bg-2);cursor:pointer;text-align:left;color:inherit;transition:border-color .15s ease,background .15s ease}',
    '.cqp-opt__ic{width:28px;height:28px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center}','.cqp-opt__ic svg{width:16px;height:16px}','.cqp-opt .tx{display:contents}',
    '.cqp-opt__ic--mk{background:var(--backgrounds-badge-blue);color:var(--text-coloured-blue)}',
    '.cqp-opt__ic--ws{background:var(--backgrounds-badge-purple,#17092b);color:var(--text-coloured-purple,#c9a3ff)}',
    '.cqp-opt i{position:absolute;top:18px;right:14px}',
    '.cqp-opt.is-on{box-shadow:0 0 0 1px var(--strokes-card-selected,#0d99ff)}',
    '.cqp-opt:hover{border-color:#5a5a5a}',
    '.cqp-opt.is-on{border-color:var(--strokes-card-selected,#0d99ff);background:var(--backgrounds-badge-blue)}',
    '.cqp-opt i{flex:none;width:16px;height:16px;margin-top:2px;border-radius:50%;border:1.5px solid var(--strokes-line-1)}',
    '.cqp-opt.is-on i{border:5px solid var(--backgrounds-button-primary)}',
    '.cqp-opt b{display:block;font:500 14px/20px var(--font-geist);letter-spacing:-.4px}',
    '.cqp-opt span span{grid-column:1/-1;display:block;margin-top:0;color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}',
    '.cqp-row>.cqp-f{flex:1 0 0}',
    '.cqp-dd{display:flex;align-items:center;gap:8px;text-align:left;cursor:pointer}',
    '.cqp-dd span{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-teritiary)}',
    '.cqp-dd.has-value span{color:var(--text-primary)}',
    '.cqp-menu{position:absolute;left:0;right:0;bottom:calc(100% + 4px);z-index:5;display:flex;flex-direction:column;gap:4px;margin:0;padding:4px;list-style:none;background:var(--backgrounds-page-bg-2);border:1px solid var(--strokes-card-default);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.25)}',
    '.cqp-menu__q{position:relative;display:flex;align-items:center;flex:none}',
    '.cqp-menu__q svg{position:absolute;left:10px;color:var(--text-teritiary);pointer-events:none}',
    '.cqp-menu__q input{width:100%;box-sizing:border-box;padding:8px 12px 8px 32px;border-radius:6px;background:var(--backgrounds-type-default-bg-1,var(--backgrounds-card-bg-2));border:1px solid var(--strokes-type-focus,var(--strokes-card-selected,#0d99ff));color:var(--text-primary);font:400 14px/20px var(--font-geist);letter-spacing:-.56px;outline:none}',
    '.cqp-menu__q input::placeholder{color:var(--text-teritiary)}',
    '.cqp-menu__l{margin:0;padding:0;list-style:none;max-height:184px;overflow-y:auto}',
    '.cqp-menu__empty{padding:8px;color:var(--text-teritiary);font:400 14px/20px var(--font-geist)}',
    '.cqp-menu li.is-kb{background:var(--backgrounds-seg-control-tabs-1)}',
    '.cqp-menu li{padding:8px;border-radius:6px;cursor:pointer;font:400 14px/20px var(--font-geist)}',
    '.cqp-menu li:hover{background:var(--backgrounds-seg-control-tabs-1);color:var(--text-primary)}',
    '.cqp-menu li.is-on{background:var(--backgrounds-button-tonal-1);color:var(--text-coloured-blue)}',
    '.cqp-cta{display:flex;align-items:center;gap:12px;width:100%;padding:12px;text-align:left;cursor:pointer;color:inherit;background:none;border:1px solid var(--strokes-card-default);border-radius:8px}',
    '.cqp-cta:hover{border-color:#5a5a5a;background:rgba(255,255,255,.03)}',
    '.cqp-ico{width:32px;height:32px;flex:none;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;background:var(--backgrounds-card-bg-4);color:var(--text-button-tonal-2)}',
    '.cqp-cta .txt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}',
    '.cqp-cta .t{font:400 14px/20px var(--font-geist)}',
    '.cqp-cta .s{color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}',
    '.cqp-cta .s .warn{color:var(--cqp-warn-fg)}',
    '.cqp-cta .go{display:inline-flex;align-items:center;gap:2px;color:var(--text-coloured-blue);font:500 12px/16px var(--font-geist)}',
    '.cqp-over{position:fixed;inset:0;z-index:251;background:rgba(18,18,18,.45)}',
    '.cqp-over[hidden]{display:none}',
    '.cqp-dlg--share{position:fixed;z-index:252;left:50%;top:calc(50% + 12px);transform:translate(-50%,-50%);width:min(580px,calc(100vw - 32px));max-height:calc(100vh - 72px)}',
    '.cqp-tabs{display:flex;flex-wrap:wrap;gap:6px}',
    '.cqp-chip{position:relative;display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;cursor:pointer;background:none;border:1px solid var(--strokes-card-default);color:var(--text-secondary);font:500 12px/16px var(--font-geist)}',
    '.cqp-chip .n{color:var(--text-teritiary);font-weight:400}',
    '.cqp-chip[aria-selected="true"]{background:var(--backgrounds-button-tonal-1);border-color:var(--strokes-card-selected,#0d99ff);color:var(--text-coloured-blue)}',
    '.cqp-chip.flag::after{content:"";position:absolute;top:-2px;right:-2px;width:7px;height:7px;border-radius:50%;background:var(--cqp-warn-fg);box-shadow:0 0 0 2px var(--backgrounds-page-bg-2)}',
    '.cqp-list{border:1px solid var(--strokes-card-default);border-radius:8px}',
    '.cqp-res+.cqp-res{border-top:1px solid var(--strokes-card-default)}',
    '.cqp-res__h{width:100%;display:flex;align-items:center;gap:12px;padding:12px;text-align:left;cursor:pointer;background:none;border:0;color:inherit;border-radius:8px}',
    '.cqp-res__h:hover{background:rgba(255,255,255,.03)}',
    '.cqp-res__h .txt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}',
    '.cqp-res__h .t{font:400 14px/20px var(--font-geist)}',
    '.cqp-res__h .s{color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}',
    '.cqp-res__n{flex:none;color:var(--text-teritiary);font:400 12px/16px var(--font-geist)}',
    '.cqp-res__n.all{color:var(--text-coloured-blue)}',
    '.cqp-res__h .chev{flex:none;color:var(--text-teritiary);transition:transform .15s;display:inline-flex}',
    '.cqp-res.is-open .chev{transform:rotate(180deg)}',
    '.cqp-res__p{display:flex;flex-direction:column;gap:6px;padding:0 12px 12px 56px}',
    '.cqp-res__p[hidden]{display:none}',
    '.cqp-cb{display:flex;align-items:center;gap:8px;min-width:0;padding:4px 0;cursor:pointer;font:400 12px/16px var(--font-geist)}',
    '.cqp-cb .l{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    /* Design-system Checkbox, size s: 16px square, 4px corners, grey ring; checked = solid blue with a white tick. */
    '.cqp-cb input{-webkit-appearance:none;appearance:none;width:16px;height:16px;margin:0;flex:none;border-radius:4px;cursor:pointer;background:var(--backgrounds-checkbox-default,#fff) center/12px 12px no-repeat;box-shadow:inset 0 0 0 1px var(--strokes-checkbox-default,#bdbdbd);transition:background-color .12s ease,box-shadow .12s ease}',
    '.cqp-cb:hover input:not(:checked){box-shadow:inset 0 0 0 1px var(--backgrounds-checkbox-focus,#0d99ff)}',
    '.cqp-cb input:checked{background-color:var(--backgrounds-checkbox-focus,#0d99ff);background-image:url(data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%2712%27%20height%3D%2712%27%20viewBox%3D%270%200%2016%2016%27%20fill%3D%27none%27%3E%3Cpath%20d%3D%27M3.5%208.5l3%203%206-6.5%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%2F%3E%3C%2Fsvg%3E);box-shadow:none}',
    '.cqp-cb input:focus-visible{outline:2px solid var(--backgrounds-checkbox-focus,#0d99ff);outline-offset:2px}',
    '.cqp-all{padding-bottom:6px;border-bottom:1px dashed var(--strokes-line-3,var(--strokes-card-default));font-weight:500}',
    '.cqp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 16px}',
    '.cqp-why{flex:none;padding:0 5px;border-radius:4px;border:1px solid var(--strokes-card-default);color:var(--text-teritiary);font:400 10px/14px var(--font-geist)}',
    '.cqp-why--secret{border-color:var(--cqp-warn-edge);color:var(--cqp-warn-fg)}',
    '.cqp-warn{display:flex;gap:8px;align-items:flex-start;margin:0;padding:8px 10px;border-radius:8px;border:1px solid var(--cqp-warn-edge);background:var(--cqp-warn-bg);color:var(--cqp-warn-fg);font:400 12px/16px var(--font-geist)}',
    '.cqp-warn svg{flex:none;margin-top:1px}',
    '.cqp-cm__sub .cqp-cm__chev{margin-left:auto}',
    '.cqp-cm__sub > svg:first-child{width:16px;height:16px}',
    '.cqp-cm__sub{display:flex !important;align-items:center;gap:8px}',
    '.cqp-cm .cqp-cm__sub[aria-expanded="true"]{background:var(--backgrounds-card-bg-4)}',
    '.cqs-split{flex:none !important;min-width:0 !important;height:32px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:flex-start;gap:8px;padding:6px 8px 6px 12px;border-radius:8px;border:0;cursor:pointer;font:500 14px/20px var(--font-geist);letter-spacing:-.56px;white-space:nowrap;transition:background .15s ease,filter .15s ease}',
    '.cqs-split svg{flex:none}',
    '.cqs-split__l{display:inline-flex;align-items:center;gap:4px}',
    '.cqs-split__chev{flex:none;display:grid;place-items:center;height:16px;padding-left:8px;border-left:1px solid color-mix(in srgb,currentColor 30%,transparent)}',
    '.cqs-split__chev svg{width:16px;height:16px;transition:transform .15s ease}',
    '.cqs-split[aria-expanded="true"] .cqs-split__chev svg{transform:rotate(180deg)}',
    '.cqs-split--panel{background:var(--backgrounds-button-tonal-1);color:var(--text-button-tonal-1)}',
    '.cqs-split--panel:hover{background:var(--backgrounds-button-hover-tonal-1,var(--backgrounds-button-tonal-1))}',
    '.cqs-menu{position:fixed;z-index:1200;width:220px;display:flex;flex-direction:column;padding:6px;border-radius:10px;box-sizing:border-box;background:var(--backgrounds-card-bg-3);border:1px solid var(--strokes-card-default);box-shadow:0 12px 32px rgba(0,0,0,.35)}',
    '.cqs-menu[hidden]{display:none}',
    '.cqs-menu button{display:flex;align-items:center;gap:10px;height:36px;padding:0 10px;border:0;border-radius:6px;background:none;text-align:left;cursor:pointer;font:400 14px/20px var(--font-geist);color:var(--text-primary)}',
    '.cqs-menu button svg{flex:none;color:var(--text-teritiary)}',
    '.cqs-menu button{transition:background .12s ease,color .12s ease}',
    '.cqs-menu button:hover,.cqs-menu button:focus-visible{background:var(--backgrounds-seg-control-tabs-1);color:var(--text-primary);outline:0}',
    '.cqs-menu button:hover svg,.cqs-menu button:focus-visible svg{color:var(--text-secondary)}',
    '.cqs-menu button:active{background:var(--strokes-card-default)}',
    '@media (max-width:560px){.cqp-row{flex-direction:column}.cqp-grid{grid-template-columns:1fr}.cqp-res__p{padding-left:12px}}'
  ].join('\n');
  document.head.appendChild(css);

  /* ── Share: a split button whose menu opens on hover ──
     As in the artifact panel elsewhere on the platform: Share, a divider,
     a chevron. Hovering (or clicking, or Enter) shows Share to marketplace
     and Share to workspace. Whoever renders the button registers what each
     choice does under window.cqShareHandlers[src]. */
  var SH = {
    share: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.66 7.5H5.83C5.39 7.5 4.96 7.67 4.65 7.98C4.34 8.30 4.16 8.72 4.16 9.16V15.83C4.16 16.27 4.34 16.69 4.65 17.01C4.96 17.32 5.39 17.5 5.83 17.5H14.16C14.60 17.5 15.03 17.32 15.34 17.01C15.65 16.69 15.83 16.27 15.83 15.83V9.16C15.83 8.72 15.65 8.30 15.34 7.98C15.03 7.67 14.60 7.5 14.16 7.5H13.33" stroke="currentColor"/><path d="M10 11.66V2.5" stroke="currentColor"/><path d="M7.5 5L10 2.5L12.5 5" stroke="currentColor"/></svg>',
    chev: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7.5L10 12.5L15 7.5" stroke="currentColor"/></svg>',
    right: '<svg class="cqp-cm__chev" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 5L12.5 10L7.5 15" stroke="currentColor"/></svg>',
    store: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l18 0"/><path d="M3 7v1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1h-18l2 -4h14l2 4"/><path d="M5 21l0 -10.15"/><path d="M19 21l0 -10.15"/><path d="M9 21v-4a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v4"/></svg>',
    team: '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.33 10.83C8.33 11.27 8.50 11.69 8.82 12.01C9.13 12.32 9.55 12.5 10 12.5C10.44 12.5 10.86 12.32 11.17 12.01C11.49 11.69 11.66 11.27 11.66 10.83C11.66 10.39 11.49 9.96 11.17 9.65C10.86 9.34 10.44 9.16 10 9.16C9.55 9.16 9.13 9.34 8.82 9.65C8.50 9.96 8.33 10.39 8.33 10.83Z" stroke="currentColor"/><path d="M6.66 17.5V16.66C6.66 16.22 6.84 15.80 7.15 15.48C7.46 15.17 7.89 15 8.33 15H11.66C12.10 15 12.53 15.17 12.84 15.48C13.15 15.80 13.33 16.22 13.33 16.66V17.5" stroke="currentColor"/><path d="M12.5 4.16C12.5 4.60 12.67 5.03 12.98 5.34C13.30 5.65 13.72 5.83 14.16 5.83C14.60 5.83 15.03 5.65 15.34 5.34C15.65 5.03 15.83 4.60 15.83 4.16C15.83 3.72 15.65 3.30 15.34 2.98C15.03 2.67 14.60 2.5 14.16 2.5C13.72 2.5 13.30 2.67 12.98 2.98C12.67 3.30 12.5 3.72 12.5 4.16Z" stroke="currentColor"/><path d="M14.16 8.33H15.83C16.27 8.33 16.69 8.50 17.01 8.82C17.32 9.13 17.5 9.55 17.5 9.99V10.83" stroke="currentColor"/><path d="M4.16 4.16C4.16 4.60 4.34 5.03 4.65 5.34C4.96 5.65 5.39 5.83 5.83 5.83C6.27 5.83 6.69 5.65 7.01 5.34C7.32 5.03 7.50 4.60 7.50 4.16C7.50 3.72 7.32 3.30 7.01 2.98C6.69 2.67 6.27 2.5 5.83 2.5C5.39 2.5 4.96 2.67 4.65 2.98C4.34 3.30 4.16 3.72 4.16 4.16Z" stroke="currentColor"/><path d="M5.83 8.33H4.16C3.72 8.33 3.30 8.50 2.98 8.82C2.67 9.13 2.5 9.55 2.5 9.99V10.83" stroke="currentColor"/></svg>'
  };
  window.cqShareHandlers = window.cqShareHandlers || {};
  window.cqShareBtn = function (src, o) {
    o = o || {};
    return '<button type="button" class="cqs-split ' + (o.cls || '') + '" data-cqs="' + src + '" aria-haspopup="menu" aria-expanded="false"' +
      (o.disabled ? ' disabled' : '') + (o.title ? ' title="' + E(o.title) + '"' : '') + '>' +
      '<span class="cqs-split__l">' + SH.share + 'Share</span><span class="cqs-split__chev">' + SH.chev + '</span></button>';
  };
  var sm = document.createElement('div');
  sm.className = 'cqs-menu'; sm.hidden = true; sm.setAttribute('role', 'menu');
  sm.innerHTML = '<button type="button" role="menuitem" data-cqs-to="marketplace">' + SH.store + 'Share to marketplace</button>' +
    '<button type="button" role="menuitem" data-cqs-to="workspace">' + SH.team + 'Share to workspace</button>';
  document.body.appendChild(sm);
  var smBtn = null, smT = 0;
  function smClose() { clearTimeout(smT); sm.hidden = true; if (smBtn) smBtn.setAttribute('aria-expanded', 'false'); smBtn = null; }
  function smOpen(btn) {
    clearTimeout(smT);
    if (btn.disabled) return;
    if (smBtn && smBtn !== btn) smBtn.setAttribute('aria-expanded', 'false');
    smBtn = btn; btn.setAttribute('aria-expanded', 'true');
    sm.hidden = false;
    var r = btn.getBoundingClientRect(), w = sm.offsetWidth, h = sm.offsetHeight;
    if (btn.dataset.cqsSide === 'right') {
      var lx = r.right + 4 + w > innerWidth - 8 ? r.left - w - 4 : r.right + 4;
      sm.style.left = Math.max(8, lx) + 'px';
      sm.style.top = Math.max(8, Math.min(r.top - 7, innerHeight - h - 8)) + 'px';
      return;
    }
    sm.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    sm.style.top = (r.bottom + 4 + h > innerHeight - 8 ? r.top - h - 4 : r.bottom + 4) + 'px';
  }
  function smLater() { clearTimeout(smT); smT = setTimeout(smClose, 220); }
  document.addEventListener('mouseover', function (e) {
    var b = e.target.closest && e.target.closest('[data-cqs]');
    if (b) return smOpen(b);
    if (e.target.closest && e.target.closest('.cqs-menu')) return clearTimeout(smT);
    if (smBtn) smLater();
  });
  document.addEventListener('click', function (e) {
    var to = e.target.closest('[data-cqs-to]');
    if (to && smBtn) {
      e.stopPropagation(); e.preventDefault();
      var src = smBtn.dataset.cqs, f = window.cqShareHandlers[src]; smClose();
      if (f) f(to.dataset.cqsTo);
      return;
    }
    var b = e.target.closest('[data-cqs]');
    if (b) { e.stopPropagation(); e.preventDefault(); if (smBtn === b && !sm.hidden) return smClose(); smOpen(b); var f1 = sm.querySelector('button'); if (f1 && e.detail === 0) f1.focus(); return; }
    if (!sm.hidden && !e.target.closest('.cqs-menu')) smClose();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sm.hidden) { e.stopPropagation(); var b = smBtn; smClose(); if (b) b.focus(); } }, true);
  window.addEventListener('scroll', function () { if (!sm.hidden) smClose(); }, true);

  /* Automations: the detail panel gets Share next to Open in builder. */
  if (PAGE === 'automation' && typeof window.openPanel === 'function') {
    var curAuto = null, _op = window.openPanel;
    window.openPanel = function (i) {
      var r = _op.apply(this, arguments);
      curAuto = AUTOS[i] || null;
      var row = document.querySelector('#auPanel .au-panel__actions');
      if (row && !row.querySelector('[data-cqs]')) {
        var more = row.querySelector('.cq-icon-btn');
        var tmp = document.createElement('div'); tmp.innerHTML = window.cqShareBtn('auto', { cls: 'cqs-split--panel' });
        row.insertBefore(tmp.firstChild, more || null);
      }
      return r;
    };
    window.cqShareHandlers.auto = function (dest) { if (curAuto) open(curAuto, dest); };
  }

  /* ── The ⋯ menu on a card or row ── */
  var cm = document.createElement('div');
  cm.className = 'cqp-cm'; cm.hidden = true; cm.setAttribute('role', 'menu');
  document.body.appendChild(cm);
  var cmItem = null;
  function closeMenu() { cm.hidden = true; cmItem = null; if (smBtn && smBtn.dataset.cqs === 'card') smClose(); }
  window.cqShareHandlers.card = function (dest) { var it = cmItem; closeMenu(); if (it) open(it.a, dest); };
  function openMenu(btn, item) {
    cmItem = item;
    cm.innerHTML =
      '<button type="button" role="menuitem" data-cqp="edit">' + IC.edit + 'Edit as new version</button>' +
      '<button type="button" role="menuitem" data-cqp="dup">' + IC.dup + 'Duplicate</button><hr />' +
      '<button type="button" role="menuitem" class="cqp-cm__sub" data-cqs="card" data-cqs-side="right" aria-haspopup="menu" aria-expanded="false">' + SH.share + '<span>Share</span>' + SH.right + '</button>';
    cm.hidden = false;
    var r = btn.getBoundingClientRect(), w = cm.offsetWidth, h = cm.offsetHeight;
    var left = Math.min(Math.max(8, r.right - w), innerWidth - w - 8);
    var top = r.bottom + 4 + h > innerHeight - 8 ? r.top - h - 4 : r.bottom + 4;
    cm.style.left = left + 'px'; cm.style.top = Math.max(8, top) + 'px';
    var first = cm.querySelector('button'); if (first) first.focus({ preventScroll: true });
  }
  /* The page's own artifact behind a card, or null for a Marketplace listing. */
  function itemAt(host) {
    var i = +host.dataset.i;
    if (PAGE === 'agent') return (typeof state === 'undefined' || state.src === 'workspace') && AGENTS[i] ? { a: AGENTS[i], i: i } : null;
    return AUTOS[i] ? { a: AUTOS[i], i: i } : null;
  }
  document.addEventListener('click', function (e) {
    var more = e.target.closest('[data-more]');
    if (more) {
      var host = more.closest('[data-i]');
      var it = host && itemAt(host);
      if (!it) return;
      e.stopPropagation(); e.preventDefault();
      if (!cm.hidden && cmItem && cmItem.a === it.a) return closeMenu();
      return openMenu(more, it);
    }
    var b = e.target.closest('[data-cqp]');
    if (b && cmItem) { e.stopPropagation(); var it2 = cmItem; closeMenu(); return act(b.dataset.cqp, it2); }
    if (!cm.hidden && !e.target.closest('.cqp-cm')) closeMenu();
  }, true);
  window.addEventListener('scroll', function () { if (!cm.hidden) closeMenu(); }, true);
  window.addEventListener('resize', closeMenu);

  function nextVersion(a) { var m = /v(\d+)/.exec(a.version || ''); return 'v' + (m ? +m[1] + 1 : 2); }
  function rerender() {
    if (PAGE === 'agent' && typeof render === 'function') render();
    if (PAGE === 'automation' && typeof renderAutos === 'function') renderAutos();
  }
  function act(k, it) {
    var a = it.a;
    if (k === 'publish') return open(a);
    if (k === 'publish-ws') return open(a, 'workspace');
    if (k === 'edit') {
      if (PAGE === 'agent' && window.agb && window.agb.editVersion) return window.agb.editVersion(it.i);
      if (typeof openPanel === 'function') openPanel(it.i);
      return say(a.name + ' opened as ' + nextVersion(a) + ' draft. The live version keeps running until you publish it.');
    }
    if (k === 'dup') {
      var c = JSON.parse(JSON.stringify(a));
      c.name = a.name + ' (copy)';
      if (PAGE === 'agent') { c.state = 'draft'; c.status = 'draft'; c.updated = 'just now'; c.runs = 0; c.usedBy = []; delete c.ref; delete c.parent; }
      else { c.runs = 0; c.pending = 0; c.last = 'just now'; c.lastN = 0; c.version = 'v1'; c.status = 'Paused'; }
      var arr = PAGE === 'agent' ? AGENTS : AUTOS;
      arr.splice(arr.indexOf(a) + 1, 0, c);
      rerender();
      return say(c.name + ' was added to your ' + (PAGE === 'agent' ? 'agents' : 'automations'));
    }
  }

  /* ── Share to marketplace, for this artifact ── */
  var P = null;
  var root = document.createElement('div');
  root.className = 'cqp'; root.hidden = true;
  root.innerHTML = '<div class="cqp-dlg" id="cqpDlg" role="dialog" aria-modal="true" aria-labelledby="cqpTitle"></div>';
  document.body.appendChild(root);
  var $ = function (id) { return document.getElementById(id); };

  /* The workspace admin's sharing policy for where this is going (Sharing settings). */
  function policy(dest) {
    var sp = window.cqReview && window.cqReview.sharePolicy; if (!sp) return null;
    var p = sp.get(); return (dest || (P && P.dest)) === 'workspace' ? p.workspace : p.marketplace;
  }
  /* What starts ticked: what the policy shares by default; without one, everything but keys, links and data. */
  function defaults() {
    var pol = policy(), sh = pol && pol.exp.share, on = {};
    P.res.forEach(function (r) { on[r.id] = new Set(r.fields.filter(function (f) { return sh && sh[r.set] ? sh[r.set].indexOf(f.k) >= 0 : !f.why; }).map(function (f) { return f.k; })); });
    return on;
  }
  function wsList() { var pol = policy('workspace'); return pol && Array.isArray(pol.exp.allowed) ? pol.exp.allowed : WORKSPACES; }
  function counts() {
    var c = { shared: 0, total: 0, priv: 0 };
    P.res.forEach(function (r) { r.fields.forEach(function (f) { c.total++; if (P.on[r.id].has(f.k)) { c.shared++; if (f.why) c.priv++; } }); });
    return c;
  }
  function plural(n, w) { return n + ' ' + (n === 1 ? w.replace(/s$/, '') : w); }
  function joinList(xs) { return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]; }
  function summary() {
    var c = counts();
    var kinds = TABS.map(function (t) { return [P.res.filter(function (r) { return r.rk === t[0]; }).length, t[1].toLowerCase()]; })
      .filter(function (x) { return x[0]; }).map(function (x) { return plural(x[0], x[1]); }).join(', ');
    return {
      html: E(kinds) + (c.priv ? ' · <span class="warn">' + c.priv + ' private ' + (c.priv === 1 ? 'detail' : 'details') + ' shared</span>' : ' · keys and links kept private'),
      text: c.shared + ' of ' + c.total + ' details shared' + (c.priv ? ' · ' + c.priv + ' private ' + (c.priv === 1 ? 'detail' : 'details') + ' included' : ' · keys and links kept private')
    };
  }

  function open(a, dest) {
    var pol = policy(dest === 'workspace' ? 'workspace' : 'marketplace');
    if (pol && (dest === 'workspace' ? !pol.exp.allowed.length : !pol.exp.allowed))
      return say(dest === 'workspace' ? 'Your workspace admin has turned off sharing to other workspaces.' : 'Your workspace admin has turned off sharing to the Marketplace.');
    P = { a: a, res: resourcesOf(a), dest: dest === 'workspace' ? 'workspace' : 'marketplace', ws: '', about: '', industry: '', func: '', share: false, tab: 'agents', open: null, dd: null, err: {} };
    P.on = defaults();
    var firstTab = TABS.filter(function (t) { return P.res.some(function (r) { return r.rk === t[0]; }); })[0];
    if (firstTab) P.tab = firstTab[0];
    root.hidden = false;
    paint();
    var ta = root.querySelector('textarea'); if (ta) ta.focus({ preventScroll: true });
  }
  function close() { root.hidden = true; P = null; var ex = document.getElementById('cqpEx'); if (ex) ex.remove(); }

  function ddOpts(key, all, val) {
    var q = (P.q || '').trim().toLowerCase();
    var hit = all.filter(function (v) { return !q || v.toLowerCase().indexOf(q) >= 0; });
    if (!hit.length) return '<li class="cqp-menu__empty" role="presentation">Nothing matches “' + E(P.q) + '”</li>';
    return hit.map(function (v, i) { return '<li role="option" class="' + (v === val ? 'is-on' : '') + (q && i === 0 ? ' is-kb' : '') + '" data-cqp-opt="' + key + '" data-v="' + E(v) + '">' + E(v) + '</li>'; }).join('');
  }
  var DD_ALL = { ws: function () { return wsList(); }, industry: function () { return INDUSTRIES; }, func: function () { return FUNCTIONS; } };

  function paint() {
    if (!P) return;
    if (P.share) return paintShare();
    var a = P.a, sum = summary(), kindWord = PAGE === 'agent' ? 'Agent' : 'Automation';
    var meta = kindWord + (a.version ? ' · ' + a.version : '') + (a.updated ? ' · Edited ' + a.updated : a.last ? ' · Last run ' + a.last : '');
    var dd = function (key, lbl, all, val) {
      return '<div class="cqp-f' + (P.err[key] ? ' has-error' : '') + '"><span class="cqp-f__l"><span>' + lbl + ' <span class="req">*</span></span></span>' +
        '<button type="button" class="cqp-in cqp-dd' + (val ? ' has-value' : '') + '" data-cqp-dd="' + key + '"><span>' + E(val || 'Select ' + lbl.toLowerCase()) + '</span>' + IC.down + '</button>' +
        (P.dd === key ? '<div class="cqp-menu' + (key === 'ws' ? ' cqp-menu--down' : '') + '">' +
          '<label class="cqp-menu__q">' + IC.search + '<input type="text" data-cqp-q="' + key + '" placeholder="Search ' + lbl.toLowerCase() + '" value="' + E(P.q || '') + '" autocomplete="off" aria-label="Search ' + lbl.toLowerCase() + '" /></label>' +
          '<ul class="cqp-menu__l" role="listbox" data-cqp-list="' + key + '">' + ddOpts(key, all, val) + '</ul></div>' : '') +
        '</div>';
    };
    $('cqpDlg').innerHTML =
      '<div class="cqp-hdr"><h2 id="cqpTitle">' + (P.dest === 'workspace' ? 'Share to workspace' : 'Share to marketplace') + '</h2><button type="button" class="cqp-x" data-cqpa="close" aria-label="Close">' + IC.close + '</button></div>' +
      '<div class="cqp-body">' +
        '<div class="cqp-art"><span class="cqp-tile cqp-tile--' + PAGE + '">' + (PAGE === 'agent' ? IC.agent : IC.flow) + '</span><span><span class="t">' + E(a.name) + '</span><span class="s">' + E(meta) + '</span></span></div>' +
        (P.dest === 'workspace' ? dd('ws', 'Workspace', wsList(), P.ws) : '') +
        '<div class="cqp-f"><span class="cqp-f__l">Name</span><span class="cqp-lockwrap"><input class="cqp-in is-locked" value="' + E(a.name) + '" readonly /><span class="cqp-lock">' + IC.lock + '</span></span>' +
          '<p class="cqp-hint">Comes from the ' + PAGE + '. Rename it in the builder to change it here.</p></div>' +
        '<div class="cqp-f"><span class="cqp-f__l">Description</span><span class="cqp-lockwrap"><input class="cqp-in is-locked" value="' + E(a.desc) + '" readonly /><span class="cqp-lock">' + IC.lock + '</span></span>' +
          '<p class="cqp-hint">Shows under its name ' + (P.dest === 'workspace' ? 'in the workspace' : 'on the Marketplace card') + '. Edit it in the builder to change it here.</p></div>' +
        (P.dest === 'workspace' ? '' :
        '<div class="cqp-f' + (P.err.about ? ' has-error' : '') + '"><span class="cqp-f__l"><span>About <span class="req">*</span></span><button type="button" class="cqp-link" data-cqpa="example" aria-expanded="' + !!P.ex + '">See an example</button></span>' +
          '<textarea class="cqp-in" data-cqp-in="about" placeholder="Describe what this ' + PAGE + ' does, how to use it...">' + E(P.about) + '</textarea>' +
          '<p class="cqp-hint">Help people understand what it does, where to use it, when it works best, and example use cases.</p></div>' +
        '<div class="cqp-row">' + dd('industry', 'Industry', INDUSTRIES, P.industry) + dd('func', 'Domain', FUNCTIONS, P.func) + '</div>') +
        /* What goes along, wherever it is published. */
        '<div class="cqp-f"><span class="cqp-f__l" style="font-weight:500">What\'s included</span>' +
          '<button type="button" class="cqp-cta" data-cqpa="share"><span class="cqp-ico">' + IC.share + '</span>' +
          '<span class="txt"><span class="t">Customize what\'s shared ' + (P.dest === 'workspace' ? 'with ' + E(P.ws || 'the workspace') : 'to Marketplace') + '</span><span class="s">' + sum.html + '</span></span>' +
          '<span class="go">Customize ' + IC.right + '</span></button></div>' +
      '</div>' +
      '<div class="cqp-ftr"><p class="cqp-hint">' + (P.dest === 'workspace' ? 'Goes for admin approval before people can use it.' : 'Goes for admin approval before it\'s listed.') + '</p><div class="cqp-acts">' +
        '<button type="button" class="cqp-btn cqp-btn--tonal" data-cqpa="close">Cancel</button>' +
        '<button type="button" class="cqp-btn cqp-btn--primary" data-cqpa="publish">' + (P.dest === 'workspace' ? 'Share to workspace' : 'Share to marketplace') + '</button></div></div>';
    placeExample();
  }
  /* Customize what's shared is the dialog's second page: it takes the
     form's place, with a back arrow to return to it. */
  /* The example floats over the dialog, under its link, so the dialog's
     scrolling never clips it. */
  function placeExample() {
    var old = document.getElementById('cqpEx'); if (old) old.remove();
    if (!P || !P.ex || P.share) return;
    var link = root.querySelector('[data-cqpa="example"]'); if (!link) return;
    var w = document.createElement('div'); w.id = 'cqpEx'; w.innerHTML = exampleHTML();
    root.appendChild(w);
    var box = w.firstChild, r = link.getBoundingClientRect(), dlg = $('cqpDlg').getBoundingClientRect();
    box.style.position = 'fixed'; box.style.right = Math.round(window.innerWidth - r.right - 4) + 'px';
    box.style.width = Math.min(460, dlg.width - 48) + 'px';
    /* Below the link when it fits, else above; either way the list scrolls
       so the buttons at the foot stay on screen. */
    var below = window.innerHeight - r.bottom - 26, above = r.top - 26, h = box.offsetHeight;
    var up = h > below && above > below, room = up ? above : below;
    var body = box.querySelector('.cqp-ex__b');
    if (body && h > room) body.style.maxHeight = Math.max(120, body.offsetHeight - (h - room)) + 'px';
    h = box.offsetHeight;
    var top = up ? Math.max(16, r.top - 10 - h) : r.bottom + 10;
    if (up) box.classList.add('is-up');
    box.style.top = Math.round(top) + 'px';
  }
  function paintShare() {
    if (!P.share) return paint();
    var sh = $('cqpDlg');
    var list = P.res.filter(function (r) { return r.rk === P.tab; });
    var rows = list.map(function (r) {
      var on = P.on[r.id], n = on.size, t = r.fields.length, isOpen = P.open === r.id;
      var secrets = r.fields.filter(function (f) { return f.why === 'Secret' && on.has(f.k); }).map(function (f) { return f.label; });
      var warn = (r.rk === 'models' || r.rk === 'integrations') && secrets.length
        ? '<p class="cqp-warn">' + IC.warn + '<span>You\'re sharing the ' + E(joinList(secrets)) + ' for ' + E(r.name) + '. ' +
          (r.rk === 'models' ? 'Anyone who adds this ' + PAGE + ' can run ' + E(r.name) + ' on your key, and you pay for every run.'
                             : 'Anyone who adds this ' + PAGE + ' can act as your account through it, and their activity shows under your name.') + '</span></p>' : '';
      var sub = r.type + (r.used ? ' · used by ' + r.used : '') + (r.on ? ' · runs on ' + r.on : '');
      return '<div class="cqp-res' + (isOpen ? ' is-open' : '') + '">' +
        '<button type="button" class="cqp-res__h" data-cqp-res="' + r.id + '" aria-expanded="' + isOpen + '"><span class="cqp-ico">' + RK_IC[r.rk] + '</span>' +
          '<span class="txt"><span class="t">' + E(r.name) + '</span><span class="s">' + E(sub) + '</span></span>' +
          '<span class="cqp-res__n' + (n === t ? ' all' : '') + '">' + (n === t ? 'All ' + t : n + ' of ' + t) + '</span><span class="chev">' + IC.down + '</span></button>' +
        '<div class="cqp-res__p"' + (isOpen ? '' : ' hidden') + '>' +
          '<label class="cqp-cb cqp-all"><input type="checkbox" data-cqp-all="' + r.id + '"' + (n === t ? ' checked' : '') + ' /><span class="l">Select all</span></label>' +
          '<div class="cqp-grid">' + r.fields.map(function (f) {
            return '<label class="cqp-cb" title="' + f.k + '"><input type="checkbox" data-cqp-f="' + r.id + '|' + f.k + '"' + (on.has(f.k) ? ' checked' : '') + ' />' +
              '<span class="l">' + E(f.label) + '</span>' + (f.why ? '<span class="cqp-why' + (f.why === 'Secret' ? ' cqp-why--secret' : '') + '">' + f.why + '</span>' : '') + '</label>';
          }).join('') + '</div>' + warn +
        '</div></div>';
    }).join('');
    sh.innerHTML =
      '<div class="cqp-hdr"><button type="button" class="cqp-x" data-cqpa="share-back" aria-label="Back to share">' + IC.back + '</button><h2 id="cqpTitle">Customize what\'s shared</h2>' +
        '<button type="button" class="cqp-x" data-cqpa="close" aria-label="Close">' + IC.close + '</button></div>' +
      '<div class="cqp-body">' +
        '<p class="cqp-hint">What starts ticked comes from your workspace admin\'s sharing settings. Tick or untick anything for this ' + PAGE + '.</p>' +
        '<div class="cqp-tabs" role="tablist">' + TABS.filter(function (t) { return P.res.some(function (r) { return r.rk === t[0]; }); }).map(function (t) {
          var flag = P.res.some(function (r) { return r.rk === t[0] && r.fields.some(function (f) { return f.why && P.on[r.id].has(f.k); }); });
          return '<button type="button" role="tab" class="cqp-chip' + (flag ? ' flag' : '') + '" data-cqp-tab="' + t[0] + '" aria-selected="' + (P.tab === t[0]) + '">' + t[1] +
            ' <span class="n">' + P.res.filter(function (r) { return r.rk === t[0]; }).length + '</span></button>';
        }).join('') + '</div>' +
        '<div class="cqp-list">' + rows + '</div>' +
      '</div>' +
      '<div class="cqp-ftr"><button type="button" class="cqp-link" data-cqpa="reset">Reset to defaults</button>' +
        '<div class="cqp-acts"><button type="button" class="cqp-btn cqp-btn--primary" data-cqpa="share-back">Save and go back</button></div></div>';
  }
  /* A worked About for this artifact: what a good one covers, so the
     people who add it from the Marketplace know what they are getting. */
  function exampleParts() {
    var a = P.a, steps = (a.steps || []).map(function (x) { return x.l; }).filter(Boolean);
    var tools = PAGE === 'agent' ? (a.tools || []) : (a.steps || []).filter(function (x) { return x.k === 'tool' || x.k === 'doc'; }).map(function (x) { return x.l; });
    var needs = P.res.filter(function (r) { return r.rk === 'integrations' || r.rk === 'models'; }).map(function (r) { return r.name; });
    var auto = PAGE === 'automation';
    return [
      ['What it does', a.desc],
      ['When to use it', auto ? 'When the same work comes in every day or week and someone on the team is doing it by hand: it runs on its own ' + (a.schedule ? '(' + a.schedule.toLowerCase() + ')' : 'on a schedule or trigger') + ' and only stops for a person where a decision is needed.'
                              : 'When someone on the team answers the same kind of question or does the same check many times a day, and wants a consistent first pass they can trust and review.'],
      [auto ? 'How it runs' : 'How it works', auto ? (steps.length ? steps.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') : '1. Picks up new work\n2. Does the checks\n3. Hands back a result')
                                              : 'It reads the request, ' + (tools.length ? 'uses ' + tools.join(' and ') + ' to look things up, ' : '') + 'and replies with the result and why, so a person can check it quickly.'],
      ['What you need to connect', needs.length ? needs.join(', ') + '. Keys and links stay private, so you add your own after adding it to your workspace.' : 'Nothing: everything it uses comes with it.'],
      ['Example', auto ? 'A finance team points it at the AP inbox. Each morning it has processed the overnight invoices, posted the routine ones and left the three that need a decision for the controller.'
                       : 'A pricing analyst asks it to check last week\'s quotes for Germany. It flags two that drifted from the approved list and explains by how much.'],
      ['Good to know', auto ? 'Anything over its limits waits at a checkpoint for a person; nothing is sent or posted without that step passing.' : 'It does not change records on its own; it suggests, and a person decides.']
    ];
  }
  function exampleText() { return exampleParts().map(function (p) { return p[0] + '\n' + p[1]; }).join('\n\n'); }
  function exampleHTML() {
    return '<div class="cqp-ex" role="dialog" aria-label="Example About">' +
      '<div class="cqp-ex__h"><b>Example About for ' + E(P.a.name) + '</b><button type="button" class="cqp-x" data-cqpa="ex-close" aria-label="Close">' + IC.close + '</button></div>' +
      '<p class="cqp-ex__lede">A good About tells someone browsing the Marketplace what this ' + PAGE + ' does, when to reach for it and what they will need. Cover these:</p>' +
      '<div class="cqp-ex__b">' + exampleParts().map(function (p) {
        return '<div class="cqp-ex__sec"><span>' + E(p[0]) + '</span><p>' + E(p[1]).replace(/\n/g, '<br>') + '</p></div>';
      }).join('') + '</div>' +
      '<div class="cqp-ex__f"><button type="button" class="cqp-btn cqp-btn--tonal" data-cqpa="ex-close">Close</button><button type="button" class="cqp-btn cqp-btn--primary" data-cqpa="ex-use">Use as a starting point</button></div></div>';
  }
  function submit() {
    if (P.dest === 'workspace') {
      P.err = { ws: !P.ws };
      if (P.err.ws) return paint();
      var wa = P.a, ws = P.ws, t0 = Date.now();
      var wsSecrets = P.res.filter(function (r) { return r.fields.some(function (f) { return f.why === 'Secret' && P.on[r.id].has(f.k); }); }).map(function (r) { return r.name; });
      var wsItem = { ref: 'shws:' + PAGE + ':' + wa.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + ':' + t0, kind: PAGE, flow: 'share-ws', target: ws,
        name: wa.name, desc: wa.desc, publisher: 'You', requester: 'Savio Govindu', workspace: 'Finance', model: wa.model || undefined,
        secrets: wsSecrets, sharedSummary: summary().text, requestedAt: t0, added: t0, needs: [], config: { done: {} } };
      if (inShell) parent.postMessage({ cqWsAdd: wsItem }, '*');
      close();
      return say(wa.name + ' was sent to the ' + ws + ' workspace. It goes for admin approval before people there can use it.',
        { label: 'Track', run: function () { if (window.mkwsTrack) window.mkwsTrack(wsItem.ref); } });
    }
    P.err = { about: !P.about.trim(), industry: !P.industry, func: !P.func };
    if (P.err.about || P.err.industry || P.err.func) return paint();
    var a = P.a, now = Date.now();
    var secrets = P.res.filter(function (r) { return r.fields.some(function (f) { return f.why === 'Secret' && P.on[r.id].has(f.k); }); }).map(function (r) { return r.name; });
    var names = function (rk) { return P.res.filter(function (r) { return r.rk === rk; }).map(function (r) { return r.name; }); };
    var slug = a.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    var item = { ref: 'pub:' + PAGE + ':' + slug + ':' + now, kind: PAGE, flow: 'publish', status: 'requested',
      name: a.name, desc: a.desc, about: P.about.trim(), industry: P.industry, func: P.func, publisher: 'You', requester: 'Savio Govindu', workspace: 'Finance',
      model: a.model || undefined, secrets: secrets, sharedSummary: summary().text,
      /* Field by field, what goes along and what stays hidden, for the admins who review it. */
      tools: names('tools'), skills: names('skills'), guards: names('guardrails'), agents: PAGE === 'automation' ? names('agents') : undefined,
      sharing: P.res.map(function (r) { return { rk: r.rk, name: r.name, type: r.type, fields: r.fields.map(function (f) { return { label: f.label, why: f.why, shared: P.on[r.id].has(f.k) }; }) }; }),
      requestedAt: now, added: now, needs: [], config: { done: {} } };
    if (inShell) parent.postMessage({ cqWsAdd: item }, '*');
    var btn = root.querySelector('[data-cqpa="publish"]'), br = btn && btn.getBoundingClientRect();
    close();
    if (inShell && window.cqHintRequests) return window.cqHintRequests(br ? { getBoundingClientRect: function () { return br; } } : null, { title: 'Sent for review' });
    say('Sent for review. ' + a.name + ' goes to your workspace admin before it is listed on the Marketplace.',
      { label: 'Track', run: function () { if (window.mkwsTrack) window.mkwsTrack(item.ref); } });
  }

  root.addEventListener('click', function (e) {
    if (!P) return;
    var t = e.target, b = t.closest('[data-cqpa]'), x;
    if (P.dd && !t.closest('[data-cqp-dd], .cqp-menu')) { P.dd = null; paint(); if (!b) return; }
    if ((x = t.closest('[data-cqp-opt]'))) { P.q = ''; P[x.dataset.cqpOpt] = x.dataset.v; P.err[x.dataset.cqpOpt] = false; P.dd = null; return paint(); }
    if ((x = t.closest('[data-cqp-dest]'))) { P.dest = x.dataset.cqpDest; P.err = {}; P.dd = null; return paint(); }
    if ((x = t.closest('[data-cqp-dd]'))) { P.dd = P.dd === x.dataset.cqpDd ? null : x.dataset.cqpDd; P.q = ''; paint(); var qi = root.querySelector('[data-cqp-q]'); if (qi) qi.focus({ preventScroll: true }); return; }
    if ((x = t.closest('[data-cqp-tab]'))) { P.tab = x.dataset.cqpTab; P.open = null; return paintShare(); }
    if ((x = t.closest('[data-cqp-res]'))) { P.open = P.open === x.dataset.cqpRes ? null : x.dataset.cqpRes; return paintShare(); }
    if (t === root) return close();
    if (!b) return;
    var k = b.dataset.cqpa;
    if (k === 'close') return close();
    if (k === 'share') { P.share = true; paint(); $('cqpDlg').querySelector('.cqp-body').scrollTop = 0; return; }
    if (k === 'share-back') { P.share = false; return paint(); }
    if (k === 'reset') { P.on = defaults(); return paintShare(); }
    if (k === 'example') { P.ex = !P.ex; return paint(); }
    if (k === 'ex-close') { P.ex = false; return paint(); }
    if (k === 'ex-use') { P.about = exampleText(); P.ex = false; P.err.about = false; paint(); var ta = root.querySelector('[data-cqp-in="about"]'); if (ta) { ta.focus(); ta.scrollTop = 0; } return; }
    if (k === 'publish') return submit();
  });
  root.addEventListener('change', function (e) {
    if (!P) return;
    var t = e.target;
    if (t.dataset.cqpAll) { var r = P.res.filter(function (x) { return x.id === t.dataset.cqpAll; })[0]; P.on[r.id] = new Set(t.checked ? r.fields.map(function (f) { return f.k; }) : []); return paintShare(); }
    if (t.dataset.cqpF) { var p = t.dataset.cqpF.split('|'); if (t.checked) P.on[p[0]].add(p[1]); else P.on[p[0]].delete(p[1]); return paintShare(); }
  });
  root.addEventListener('input', function (e) {
    if (P && e.target.dataset.cqpQ) {
      var k = e.target.dataset.cqpQ, ul = root.querySelector('[data-cqp-list="' + k + '"]');
      P.q = e.target.value; if (ul) { ul.innerHTML = ddOpts(k, DD_ALL[k](), P[k]); ul.scrollTop = 0; }
      return;
    }
    if (!P || !e.target.dataset.cqpIn) return;
    P.about = e.target.value;
    if (P.err.about && P.about.trim()) { P.err.about = false; e.target.closest('.cqp-f').classList.remove('has-error'); }
  });
  root.addEventListener('keydown', function (e) {
    if (!P || !e.target.dataset || !e.target.dataset.cqpQ) return;
    var ul = root.querySelector('[data-cqp-list="' + e.target.dataset.cqpQ + '"]'); if (!ul) return;
    var items = [].slice.call(ul.querySelectorAll('[data-cqp-opt]')), cur = ul.querySelector('.is-kb'), i = items.indexOf(cur);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!items.length) return;
      i = e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1);
      if (cur) cur.classList.remove('is-kb'); items[i].classList.add('is-kb'); items[i].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); if (cur || items.length === 1) (cur || items[0]).click(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!cm.hidden) { e.stopPropagation(); return closeMenu(); }
    if (!P) return;
    e.stopPropagation();
    if (P.dd) { P.dd = null; P.q = ''; return paint(); }
    if (P.share) { P.share = false; return paint(); }
    close();
  }, true);

  /* From the Profile: publish a named artifact, or point to the ⋯ menu. */
  window.addEventListener('message', function (e) {
    var f = (e.data || {}).cqFocus;
    if (typeof f !== 'string' || f.indexOf('publish') !== 0) return;
    var name = f.slice(8), arr = PAGE === 'agent' ? AGENTS : AUTOS;
    var a = name && arr.filter(function (x) { return x.name === name; })[0];
    setTimeout(function () {
      if (a) open(a);
      else say('To share, open the ⋯ on a' + (PAGE === 'agent' ? 'n agent' : 'n automation') + ' and choose Share to marketplace.');
    }, 300);
  });

  window.cqPublish = { open: open };
})();
