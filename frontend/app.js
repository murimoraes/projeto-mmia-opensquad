/**
 * MMIA — MMA Intelligence Analysis
 * Frontend Application
 * Reads JSON outputs from the MMIA pipeline and renders the dashboard.
 */

'use strict';

// ─── State ────────────────────────────────────────────────────────────────────
const state = {
  fighterData:       null,
  biomechanicalData: null,
  metricsData:       null,
  gameplanData:      null,
};

// ─── Bootstrap ────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  renderEmptyState();
});

// ─── File Input Handler ───────────────────────────────────────────────────────
function handleFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      detectAndLoad(data, file.name);
    } catch {
      alert('Arquivo JSON inválido.');
    }
  };
  reader.readAsText(file);
}

function detectAndLoad(data, filename) {
  if (filename.includes('fighter-data') || data.collection_metadata) {
    state.fighterData = data;
    renderFighterHeader(data);
  } else if (filename.includes('biomechanical') || data.fighter_biomechanics) {
    state.biomechanicalData = data;
    renderBiomechanical(data);
  } else if (filename.includes('metrics') || data.matchup_comparison) {
    state.metricsData = data;
    renderMetrics(data);
  } else if (filename.includes('gameplan') || data.plan_a) {
    state.gameplanData = data;
    renderGameplan(data);
  } else {
    alert('Tipo de arquivo não reconhecido. Carregue: fighter-data.json, biomechanical-analysis.json, fighter-metrics.json ou gameplan.json');
  }
}

// ─── Demo Data ────────────────────────────────────────────────────────────────
function loadDemo() {
  const demoMetrics = getDemoMetrics();
  const demoBio     = getDemoBio();
  const demoGameplan= getDemoGameplan();
  const demoFighter = getDemoFighter();

  state.fighterData       = demoFighter;
  state.biomechanicalData = demoBio;
  state.metricsData       = demoMetrics;
  state.gameplanData      = demoGameplan;

  renderFighterHeader(demoFighter);
  renderMetrics(demoMetrics);
  renderBiomechanical(demoBio);
  renderGameplan(demoGameplan);
}

function loadData() {
  alert('Para carregar dados de uma run específica, use o botão "Import JSON" e selecione um dos arquivos de output da análise.');
}

// ─── Render: Fighter Header ───────────────────────────────────────────────────
function renderFighterHeader(data) {
  const f = data.fighter;
  const o = data.opponent;

  document.getElementById('fighter-name').textContent   = f.name || '—';
  document.getElementById('fighter-record').textContent = f.record || '—';
  document.getElementById('fighter-weight').textContent = f.weight_class || '—';
  document.getElementById('fighter-stance').textContent = f.stance || '—';
  document.getElementById('fighter-form').textContent   = `Forma recente: ${f.recent_form || '—'}`;

  document.getElementById('opponent-name').textContent   = o.name || '—';
  document.getElementById('opponent-record').textContent = o.record || '—';
  document.getElementById('opponent-weight').textContent = o.weight_class || '—';
  document.getElementById('opponent-stance').textContent = o.stance || '—';
  document.getElementById('opponent-form').textContent   = `Forma recente: ${o.recent_form || '—'}`;

  const rounds = data.collection_metadata?.fight_rounds || 3;
  document.getElementById('rounds-badge').textContent = `${rounds}R`;
  document.getElementById('analysis-date').textContent = formatDate(data.collection_metadata?.timestamp);
}

// ─── Render: Metrics ─────────────────────────────────────────────────────────
function renderMetrics(data) {
  const fm = data.fighter_metrics?.primary_stats || {};
  const om = data.opponent_metrics?.primary_stats || {};
  const mc = data.matchup_comparison || {};

  // Metric cards
  const metrics = [
    { label: 'Power Index',    f: fmt(fm.power_index),   o: fmt(om.power_index),   edge: mc.striking_edge },
    { label: 'Finish Rate',    f: pct(fm.finish_rate),   o: pct(om.finish_rate),   edge: mc.striking_edge },
    { label: 'SSA Estimada',   f: pct(fm.estimated_ssa), o: pct(om.estimated_ssa), edge: mc.striking_edge },
    { label: 'SOR Estimado',   f: fmt(fm.estimated_sor), o: fmt(om.estimated_sor), edge: mc.striking_edge },
  ];

  const grid = document.getElementById('matchup-grid');
  grid.innerHTML = metrics.map(m => {
    const edgeClass = !m.edge ? 'neu' : m.edge > 0 ? 'pos' : 'neg';
    const edgeLabel = !m.edge ? 'NEUTRO' : m.edge > 0 ? `+${(m.edge * 100).toFixed(0)}` : `${(m.edge * 100).toFixed(0)}`;
    return `
      <div class="metric-card">
        <div class="metric-label">${m.label}</div>
        <div class="metric-values">
          <span class="metric-val blue">${m.f}</span>
          <span class="metric-edge ${edgeClass}">${edgeLabel}</span>
          <span class="metric-val red">${m.o}</span>
        </div>
      </div>`;
  }).join('');

  // Edge bars
  const dims = [
    { label: 'Striking',    edge: mc.striking_edge },
    { label: 'Grappling',   edge: mc.grappling_edge },
    { label: 'Wrestling',   edge: mc.wrestling_edge },
    { label: 'Submission',  edge: mc.submission_edge },
    { label: 'Cardio',      edge: mc.cardio_edge },
  ];

  const edgeChart = document.getElementById('edge-chart');
  edgeChart.innerHTML = dims.map(d => {
    const e = d.edge || 0;
    const abs = Math.min(Math.abs(e) * 100, 50);
    const isBlue = e >= 0;
    return `
      <div class="edge-row">
        <div class="edge-label">${d.label}</div>
        <div class="edge-bar-track">
          <div class="edge-center"></div>
          <div class="edge-bar-fill ${isBlue ? 'blue' : 'red'}" style="width:${abs}%"></div>
        </div>
        <div class="edge-label right">${e > 0 ? 'Rocha' : e < 0 ? 'Samuel' : 'Neutro'}</div>
      </div>`;
  }).join('');

  // Fatigue
  const fp = data.fighter_metrics?.fatigue_projection?.projections || {};
  const rounds = Object.keys(fp);
  if (rounds.length) {
    const maxVal = Math.max(...rounds.map(r => fp[r]));
    const fatigue = document.getElementById('fatigue-chart');
    fatigue.innerHTML = `
      <div class="fatigue-row">
        <div class="fatigue-header">
          <span style="color:var(--blue-light)">● ${data.fighter || 'Lutador'}</span>
          <span style="color:var(--text-3)">Projeção de output por round</span>
        </div>
        <div class="fatigue-bars">
          ${rounds.map(r => {
            const v = fp[r];
            const h = Math.round((v / maxVal) * 72);
            const pct = Math.round((v / (data.fighter_metrics?.fatigue_projection?.base_sor_estimated || maxVal)) * 100);
            return `
              <div class="fatigue-bar-col">
                <div class="fatigue-pct">${pct}%</div>
                <div class="fatigue-bar blue-bar" style="height:${h}px"></div>
                <div class="fatigue-round-label">${r}</div>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  // Risk Windows
  const risks = data.risk_windows || [];
  const riskEl = document.getElementById('risk-windows');
  riskEl.innerHTML = risks.length ? risks.map(r => `
    <div class="window-card ${(r.risk_level||'').toLowerCase()}">
      <div class="window-round">
        <span class="badge">${r.round || '—'}</span>
        <span style="color:var(--red)">${r.risk_level || ''}</span>
      </div>
      <div class="window-condition">${r.condition || ''}</div>
      <div class="window-reason">${r.reason || ''}</div>
      ${r.mitigation ? `<div class="window-action">${r.mitigation}</div>` : ''}
    </div>`).join('') : '<div class="matchup-placeholder"><div class="placeholder-icon">✅</div><p>Nenhuma janela de risco identificada.</p></div>';

  // Opportunity Windows
  const opps = data.opportunity_windows || [];
  const oppEl = document.getElementById('opp-windows');
  oppEl.innerHTML = opps.length ? opps.map(o => `
    <div class="window-card opp">
      <div class="window-round">
        <span class="badge">${o.round || '—'}</span>
        <span style="color:var(--blue-light)">${o.opportunity_level || ''}</span>
      </div>
      <div class="window-condition">${o.condition || ''}</div>
      <div class="window-reason">${o.reason || ''}</div>
      ${o.recommended_action ? `<div class="window-action">${o.recommended_action}</div>` : ''}
    </div>`).join('') : '<div class="matchup-placeholder"><div class="placeholder-icon">🎯</div><p>—</p></div>';

  // Victory Scenarios
  const scenarios = data.victory_scenarios || [];
  const scenEl = document.getElementById('scenarios-grid');
  scenEl.innerHTML = scenarios.length ? scenarios.map(s => {
    const prob = s.rocha_win_probability || s.silva_win_probability || 0;
    const pctVal = Math.round(prob * 100);
    const cls = pctVal >= 65 ? 'high' : pctVal >= 45 ? 'mid' : 'low';
    const barCls = pctVal >= 65 ? 'high-bar' : pctVal >= 45 ? '' : 'low-bar';
    return `
      <div class="scenario-card">
        <div class="scenario-name">${(s.scenario || '').replace(/_/g,' ')}</div>
        <div class="scenario-prob ${cls}">${pctVal}%</div>
        <div class="scenario-bar"><div class="scenario-bar-fill ${barCls}" style="width:${pctVal}%"></div></div>
        <div class="scenario-interval">Intervalo: ${s.confidence_interval || '—'}</div>
        ${s.key_condition ? `<div class="scenario-condition">${s.key_condition}</div>` : ''}
      </div>`;
  }).join('') : '<div class="matchup-placeholder"><div class="placeholder-icon">🏆</div><p>—</p></div>';
}

// ─── Render: Biomechanical ────────────────────────────────────────────────────
function renderBiomechanical(data) {
  const habits = data.opponent_biomechanics?.identified_habits || [];
  const habitsEl = document.getElementById('habits-grid');
  habitsEl.innerHTML = habits.length ? `<div class="habits-list">${habits.map(h => `
    <div class="habit-card">
      <div class="habit-header">
        <div class="habit-name">${h.habit?.replace(/_/g,' ') || '—'}</div>
        <div class="habit-conf">${Math.round((h.confidence || 0) * 100)}%</div>
      </div>
      <div class="habit-desc">${h.description || ''}</div>
      <div class="habit-freq">${h.frequency || ''}</div>
      ${h.counter_suggestion ? `<div class="habit-counter">${h.counter_suggestion}</div>` : ''}
      ${h.counter_opportunity ? '<span class="opportunity-flag">⚡ Exploitável</span>' : ''}
    </div>`).join('')}</div>` : '<div class="matchup-placeholder"><div class="placeholder-icon">🦴</div><p>Nenhum hábito identificado nos dados.</p></div>';
}

// ─── Render: Gameplan ─────────────────────────────────────────────────────────
function renderGameplan(data) {
  const pa = data.plan_a || {};
  const pb = data.plan_b || {};
  const pc = data.plan_c || {};

  const gameplanEl = document.getElementById('gameplan-content');
  gameplanEl.innerHTML = `
    <div class="plans-grid">
      ${renderPlan('a', 'A', pa)}
      ${renderPlan('b', 'B', pb)}
      ${renderPlan('c', 'C', pc)}
    </div>`;

  // Round breakdown
  const rounds = data.round_breakdown || [];
  const rdEl = document.getElementById('round-breakdown');
  rdEl.innerHTML = rounds.length ? `<div class="rounds-list">${rounds.map(r => {
    const en = (r.energy_level || 'medium').toLowerCase();
    return `
      <div class="round-row">
        <div class="round-num">R${r.round}</div>
        <div class="round-content">
          <div class="round-objective">${r.objective || ''}</div>
          <div class="round-tactic">${r.primary_tactic || ''}</div>
          ${r.alert ? `<div class="round-alert">${r.alert}</div>` : ''}
        </div>
        <div class="round-energy ${en}">${r.energy_level || ''}</div>
      </div>`;
  }).join('')}</div>` : '<div class="matchup-placeholder"><div class="placeholder-icon">🔔</div><p>—</p></div>';

  // Counters
  const counters = data.specific_counters || [];
  const ctrEl = document.getElementById('counters-grid');
  ctrEl.innerHTML = counters.length ? `<div class="counters-list">${counters.map(c => {
    const p = (c.priority || 'medium').toLowerCase().split(' ')[0];
    return `
      <div class="counter-card ${p}">
        <div class="counter-priority ${p}">${c.priority || ''}</div>
        <div class="counter-habit">${c.opponent_habit || ''}</div>
        <div class="counter-cue">${c.cue || ''}</div>
        <div class="counter-action">${c.counter_action || ''}</div>
        <div class="counter-freq">${c.frequency || ''}</div>
      </div>`;
  }).join('')}</div>` : '<div class="matchup-placeholder"><div class="placeholder-icon">🥊</div><p>—</p></div>';
}

function renderPlan(key, label, plan) {
  if (!plan || !plan.name) return '';
  const phases = plan.phases ? Object.entries(plan.phases).map(([r,v]) => `<div class="round-tactic"><strong>${r}:</strong> ${v}</div>`).join('') : '';
  return `
    <div class="plan-card plan-${key}">
      <div class="plan-badge ${key}">Plano ${label}</div>
      <div class="plan-name">${plan.name}</div>
      <div class="plan-trigger"><strong>Gatilho:</strong> ${plan.trigger || plan.key_tactic || ''}</div>
      <div class="plan-objective">${plan.objective || ''}</div>
      ${phases}
      ${plan.exit_condition ? `<div class="plan-exit">Saída: ${plan.exit_condition}</div>` : ''}
      ${plan.immediate_actions ? `<div class="plan-exit">${(plan.immediate_actions || []).join(' · ')}</div>` : ''}
    </div>`;
}

// ─── Render: Empty State ──────────────────────────────────────────────────────
function renderEmptyState() {
  // Default state — placeholders already in HTML
}

// ─── Utils ────────────────────────────────────────────────────────────────────
function fmt(val) {
  if (val === undefined || val === null || val === 'not_available') return '—';
  if (typeof val === 'number') return val.toFixed(2);
  return String(val);
}

function pct(val) {
  if (val === undefined || val === null || val === 'not_available') return '—';
  if (typeof val === 'number') return `${(val * 100).toFixed(0)}%`;
  return String(val);
}

function formatDate(ts) {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleDateString('pt-BR', { day:'2-digit', month:'short', year:'numeric' });
  } catch { return ts; }
}

// ─── Demo Data ────────────────────────────────────────────────────────────────
function getDemoFighter() {
  return {
    collection_metadata: { timestamp: '2026-05-20T12:00:00Z', fight_rounds: 3, completeness_score: 0.72 },
    fighter: { name: 'Matheus Rocha', record: '8-1-0', weight_class: 'Lightweight', stance: 'Orthodox', recent_form: 'W-W-L (últimas 3)' },
    opponent: { name: 'Samuel Marcos', record: '10-3-0', weight_class: 'Lightweight', stance: 'Orthodox', recent_form: 'L-W-W (últimas 3)' }
  };
}

function getDemoMetrics() {
  return {
    fighter_metrics: {
      primary_stats: { power_index: 0.75, finish_rate: 1.0, estimated_ssa: 0.62, estimated_sor: 6.8 },
      fatigue_projection: { base_sor_estimated: 6.8, projections: { R1: 6.8, R2: 6.56, R3: 6.02 } }
    },
    opponent_metrics: {
      primary_stats: { power_index: 0.70, finish_rate: 0.90, estimated_ssa: 0.55, estimated_sor: 5.5 },
      identified_weaknesses: [
        { dimension: 'striking_when_grappling', evidence: 'Transição grappling→striking abre janela de counter', severity: 'high', exploitability: 0.82 },
        { dimension: 'late_round_cardio', evidence: 'Derrota por decisão no LFA 212 sugere queda de ritmo no R3', severity: 'medium', exploitability: 0.71 }
      ]
    },
    matchup_comparison: { striking_edge: 0.35, grappling_edge: -0.55, wrestling_edge: -0.40, submission_edge: -0.60, cardio_edge: 0.10 },
    risk_windows: [
      { round: 'Todos', condition: 'Clinch / Grappling', risk_level: 'HIGH', reason: 'Samuel tem 3x RNC e alta eficiência em submissions', mitigation: 'Evitar clinch. Se for ao chão, defender posição imediatamente.' }
    ],
    opportunity_windows: [
      { round: 'R1', condition: 'Striking à distância', opportunity_level: 'HIGH', reason: 'Matheus é striker puro — vantagem de +0.35 em striking', recommended_action: 'Dominar R1 no pé, acumular pontos antes de Samuel estabelecer o ritmo.' },
      { round: 'R3', condition: 'Cardio superior se R3 for striuking', opportunity_level: 'MEDIUM', reason: 'Derrota recente por UD sugere queda de ritmo de Samuel no R3', recommended_action: 'Aumentar volume no R3 se luta estiver no pé.' }
    ],
    victory_scenarios: [
      { scenario: 'striking_match', rocha_win_probability: 0.75, confidence_interval: '0.65-0.85', key_condition: 'Luta permanece no pé, sem grappling de Samuel' },
      { scenario: 'grappling_match', rocha_win_probability: 0.22, confidence_interval: '0.14-0.30', key_condition: 'Samuel consegue takedown e mantém controle' },
      { scenario: 'decisão_3_rounds', rocha_win_probability: 0.58, confidence_interval: '0.48-0.68', key_condition: 'Matheus domina R1 e R3, Samuel domina R2' }
    ]
  };
}

function getDemoBio() {
  return {
    opponent_biomechanics: {
      identified_habits: [
        { habit: 'level_change_telegraph', description: 'Samuel abaixa o nível com look down antes de tentar o takedown', frequency: '4/5 takedown attempts', confidence: 0.82, counter_opportunity: true, counter_suggestion: 'Sprawl imediato + front headlock ao detectar look down' },
        { habit: 'overextension_after_cross', description: 'Cross direito frequentemente sobrestende, deixando flanco aberto', frequency: '3/6 cross attempts', confidence: 0.74, counter_opportunity: true, counter_suggestion: 'Left hook no contra-tempo imediatamente após cross de Samuel' },
        { habit: 'clinch_seeking_when_hurt', description: 'Busca o clinch ativamente quando recebe striking damage', frequency: '2/2 hurt situations', confidence: 0.88, counter_opportunity: false, counter_suggestion: 'Criar ângulo e sair do clinch rapidamente, não perseguir KO no clinch' }
      ]
    }
  };
}

function getDemoGameplan() {
  return {
    plan_a: { name: 'Striking Dominance', trigger: 'Luta começa — ativar imediatamente', objective: 'Dominar a distância com striking, impedir o grappling de Samuel', phases: { R1: 'Estabelecer jab e low kicks. MANTER DISTÂNCIA. Nenhum clinch.', R2: 'Aumentar volume. Counter no cross com left hook. Sprawl qualquer takedown.', R3: 'Finalizar ou acumular pontos. Samuel cansado — manter pressão de striking.' }, exit_condition: 'Se 2+ takedowns completados por Samuel → Plano B' },
    plan_b: { name: 'Damage Control', trigger: '2+ takedowns completados em qualquer round', objective: 'Sobreviver ao grappling e retornar para o striking', key_tactic: 'Wall work: usar grades, defender guard, buscar up-kick ou standup imediato' },
    plan_c: { name: 'Emergency Reset', trigger: 'Submissions attempt com posição avançada de Samuel', objective: 'Defender submission, buscar standup, recomeçar no pé', immediate_actions: ['Mãos no pescoço — nunca deixar RNC estabelecer', 'Turtle position se necessário', 'Corner stoppage aceitável > lesão por submission'] },
    round_breakdown: [
      { round: 1, objective: 'Estabelecer distância', energy_level: 'HIGH', primary_tactic: 'Jab + low kicks + footwork lateral. ZERO clinch. Leitura do Samuel.', alert: 'Se Samuel avançar para clínch — criar ângulo e sair.' },
      { round: 2, objective: 'Dominar no striking', energy_level: 'HIGH', primary_tactic: 'Aumentar volume. Counter no cross de Samuel. Sprawl agressivo.', alert: 'Não perseguir KO desnecessariamente — pontos acumulados são suficientes.' },
      { round: 3, objective: 'Fechar com vantagem', energy_level: 'MEDIUM', primary_tactic: 'Manter pace. Samuel cansa (histórico LFA 212). Volume sustentado.', alert: 'Se placar apertado — ir buscar o finish com agressividade controlada.' }
    ],
    specific_counters: [
      { opponent_habit: 'Level change / Look down telegraph', cue: 'Samuel olha para baixo (look down) antes do takedown', counter_action: 'Sprawl imediato + front headlock. Não deixar completar.', frequency: '4/5 takedown attempts', priority: 'CRITICAL' },
      { opponent_habit: 'Cross overextension', cue: 'Cross direito sobrestende deixando flanco esquerdo aberto', counter_action: 'Left hook no contra-tempo — janela de 0.3s após o cross', frequency: '3/6 crosses', priority: 'HIGH' },
      { opponent_habit: 'Clinch seeking quando hurt', cue: 'Samuel avança para o corpo quando recebe damage', counter_action: 'Criar ângulo lateral e sair do range de clinch. NÃO perseguir.', frequency: '2/2 hurt situations', priority: 'HIGH' }
    ]
  };
}
