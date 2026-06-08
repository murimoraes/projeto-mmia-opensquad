/**
 * MMIA — MMA Intelligence Analysis
 * Frontend Application — Matheus "Sniper" Rocha × Lucas "Boyka" de Araujo
 * Data coletada em 08/06/2026
 */

'use strict';

const state = {
  fighterData:       null,
  biomechanicalData: null,
  metricsData:       null,
  gameplanData:      null,
};

document.addEventListener('DOMContentLoaded', () => {
  loadDemo();
});

// ─── File Input ───────────────────────────────────────────────────────────────
function handleFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      detectAndLoad(data, file.name);
    } catch { alert('Arquivo JSON inválido.'); }
  };
  reader.readAsText(file);
}

function detectAndLoad(data, filename) {
  if (filename.includes('fighter-data') || data.collection_metadata) {
    state.fighterData = data; renderFighterHeader(data);
  } else if (filename.includes('biomechanical') || data.fighter_biomechanics) {
    state.biomechanicalData = data; renderBiomechanical(data);
  } else if (filename.includes('metrics') || data.matchup_comparison) {
    state.metricsData = data; renderMetrics(data);
  } else if (filename.includes('gameplan') || data.plan_a) {
    state.gameplanData = data; renderGameplan(data);
  } else {
    alert('Tipo não reconhecido. Use: fighter-data.json, biomechanical-analysis.json, fighter-metrics.json ou gameplan.json');
  }
}

function loadData() {
  alert('Use o botão "Import JSON" e selecione um arquivo de output da análise.');
}

// ─── Auto-load ────────────────────────────────────────────────────────────────
function loadDemo() {
  const demoFighter  = getDemoFighter();
  const demoMetrics  = getDemoMetrics();
  const demoBio      = getDemoBio();
  const demoGameplan = getDemoGameplan();

  state.fighterData       = demoFighter;
  state.biomechanicalData = demoBio;
  state.metricsData       = demoMetrics;
  state.gameplanData      = demoGameplan;

  renderFighterHeader(demoFighter);
  renderFightHistory(demoFighter);
  renderMetrics(demoMetrics);
  renderBiomechanical(demoBio);
  renderGameplan(demoGameplan);
}

// ─── Render: Fighter Header ───────────────────────────────────────────────────
function renderFighterHeader(data) {
  const f = data.fighter;
  const o = data.opponent;

  document.getElementById('fighter-name').textContent   = f.name;
  document.getElementById('fighter-record').textContent = f.record;
  document.getElementById('fighter-weight').textContent = f.weight_class;
  document.getElementById('fighter-stance').textContent = f.stance;
  document.getElementById('fighter-form').textContent   = `Forma recente: ${f.recent_form}`;

  document.getElementById('opponent-name').textContent   = o.name;
  document.getElementById('opponent-record').textContent = o.record;
  document.getElementById('opponent-weight').textContent = o.weight_class;
  document.getElementById('opponent-stance').textContent = o.stance;
  document.getElementById('opponent-form').textContent   = `Forma recente: ${o.recent_form}`;

  document.getElementById('rounds-badge').textContent  = `${data.collection_metadata?.fight_rounds || 3}R`;
  document.getElementById('analysis-date').textContent = formatDate(data.collection_metadata?.timestamp);

  // Extra tags
  const fMeta = document.getElementById('fighter-meta');
  const oMeta = document.getElementById('opponent-meta');
  if (f.extra_tags) f.extra_tags.forEach(t => {
    const el = document.createElement('span');
    el.className = 'meta-pill'; el.textContent = t; fMeta.appendChild(el);
  });
  if (o.extra_tags) o.extra_tags.forEach(t => {
    const el = document.createElement('span');
    el.className = 'meta-pill'; el.textContent = t; oMeta.appendChild(el);
  });
}

// ─── Render: Fight History ────────────────────────────────────────────────────
function renderFightHistory(data) {
  const fh = document.getElementById('fighter-history');
  const oh = document.getElementById('opponent-history');
  if (!fh || !oh) return;

  fh.innerHTML = renderHistoryTable(data.fighter.fight_history || [], data.fighter.name);
  oh.innerHTML = renderHistoryTable(data.opponent.fight_history || [], data.opponent.name, true);
}

function renderHistoryTable(fights, name, reversed = false) {
  if (!fights.length) return '<p style="color:var(--text-3);padding:12px 0">Sem dados</p>';
  const rows = fights.map(f => {
    const cls = f.result === 'WIN' ? 'win' : f.result === 'LOSS' ? 'loss' : 'draw';
    return `
      <tr>
        <td><span class="result-badge ${cls}">${f.result}</span></td>
        <td class="td-name">${f.opponent}</td>
        <td class="td-method">${f.method}</td>
        <td class="td-rd">${f.round ? 'R'+f.round : '—'}</td>
        <td class="td-event">${f.event}</td>
        <td class="td-date">${f.date || ''}</td>
      </tr>`;
  });
  return `
    <table class="history-table">
      <thead><tr>
        <th></th><th>Oponente</th><th>Método</th><th>Rd</th><th>Evento</th><th>Data</th>
      </tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>`;
}

// ─── Render: Metrics ─────────────────────────────────────────────────────────
function renderMetrics(data) {
  const fm = data.fighter_metrics?.primary_stats || {};
  const om = data.opponent_metrics?.primary_stats || {};
  const mc = data.matchup_comparison || {};

  const metrics = [
    { label: 'Win Rate',        f: pct(fm.win_rate),        o: pct(om.win_rate),        edge: mc.striking_edge },
    { label: 'Finish Rate',     f: pct(fm.finish_rate),     o: pct(om.finish_rate),     edge: mc.striking_edge },
    { label: 'Power Index',     f: fmt(fm.power_index),     o: fmt(om.power_index),     edge: mc.striking_edge },
    { label: 'SOR Estimado',    f: fmt(fm.estimated_sor),   o: fmt(om.estimated_sor),   edge: mc.cardio_edge },
  ];

  document.getElementById('matchup-grid').innerHTML = metrics.map(m => {
    const edgeClass = !m.edge ? 'neu' : m.edge > 0 ? 'pos' : 'neg';
    const edgeLabel = !m.edge ? 'NEUTRO' : m.edge > 0
      ? `+${(m.edge*100).toFixed(0)} Rocha`
      : `+${(Math.abs(m.edge)*100).toFixed(0)} Boyka`;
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

  // Edge Bars
  const dims = [
    { label: 'Striking',   edge: mc.striking_edge },
    { label: 'Grappling',  edge: mc.grappling_edge },
    { label: 'Wrestling',  edge: mc.wrestling_edge },
    { label: 'Cardio',     edge: mc.cardio_edge },
    { label: 'Experiência',edge: mc.experience_edge },
  ];
  document.getElementById('edge-chart').innerHTML = dims.map(d => {
    const e   = d.edge || 0;
    const abs = Math.min(Math.abs(e) * 100, 50);
    const isBlue = e >= 0;
    const lbl = e > 0 ? 'Rocha' : e < 0 ? 'Boyka' : 'Neutro';
    return `
      <div class="edge-row">
        <div class="edge-label">${d.label}</div>
        <div class="edge-bar-track">
          <div class="edge-center"></div>
          <div class="edge-bar-fill ${isBlue ? 'blue' : 'red'}" style="width:${abs}%"></div>
        </div>
        <div class="edge-label right">${lbl}</div>
      </div>`;
  }).join('');

  // Fatigue
  const fp = data.fighter_metrics?.fatigue_projection?.projections || {};
  const rounds = Object.keys(fp);
  if (rounds.length) {
    const maxVal = Math.max(...rounds.map(r => fp[r]));
    document.getElementById('fatigue-chart').innerHTML = `
      <div class="fatigue-row">
        <div class="fatigue-header">
          <span style="color:var(--blue-light)">● Matheus Rocha</span>
          <span style="color:var(--text-3)">Projeção de output ofensivo por round</span>
        </div>
        <div class="fatigue-bars">
          ${rounds.map(r => {
            const v = fp[r];
            const h = Math.round((v / maxVal) * 72);
            const p = Math.round((v / (data.fighter_metrics?.fatigue_projection?.base_sor_estimated || maxVal)) * 100);
            return `
              <div class="fatigue-bar-col">
                <div class="fatigue-pct">${p}%</div>
                <div class="fatigue-bar blue-bar" style="height:${h}px"></div>
                <div class="fatigue-round-label">${r}</div>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  // Risk Windows
  const risks = data.risk_windows || [];
  document.getElementById('risk-windows').innerHTML = risks.length ? risks.map(r => `
    <div class="window-card ${(r.risk_level||'').toLowerCase()}">
      <div class="window-round">
        <span class="badge">${r.round || '—'}</span>
        <span style="color:var(--red)">${r.risk_level || ''}</span>
      </div>
      <div class="window-condition">${r.condition || ''}</div>
      <div class="window-reason">${r.reason || ''}</div>
      ${r.mitigation ? `<div class="window-action">${r.mitigation}</div>` : ''}
    </div>`).join('') : '<div class="matchup-placeholder"><div class="placeholder-icon">✅</div><p>Sem alertas críticos.</p></div>';

  // Opportunity Windows
  const opps = data.opportunity_windows || [];
  document.getElementById('opp-windows').innerHTML = opps.length ? opps.map(o => `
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
  document.getElementById('scenarios-grid').innerHTML = scenarios.length ? scenarios.map(s => {
    const prob    = s.rocha_win_probability || 0;
    const pctVal  = Math.round(prob * 100);
    const cls     = pctVal >= 65 ? 'high' : pctVal >= 45 ? 'mid' : 'low';
    const barCls  = pctVal >= 65 ? 'high-bar' : pctVal >= 45 ? '' : 'low-bar';
    return `
      <div class="scenario-card">
        <div class="scenario-name">${(s.scenario||'').replace(/_/g,' ')}</div>
        <div class="scenario-prob ${cls}">${pctVal}%</div>
        <div class="scenario-bar"><div class="scenario-bar-fill ${barCls}" style="width:${pctVal}%"></div></div>
        <div class="scenario-interval">IC: ${s.confidence_interval || '—'}</div>
        ${s.key_condition ? `<div class="scenario-condition">${s.key_condition}</div>` : ''}
      </div>`;
  }).join('') : '';
}

// ─── Render: Biomechanical ────────────────────────────────────────────────────
function renderBiomechanical(data) {
  const habits = data.opponent_biomechanics?.identified_habits || [];
  document.getElementById('habits-grid').innerHTML = habits.length
    ? `<div class="habits-list">${habits.map(h => `
        <div class="habit-card">
          <div class="habit-header">
            <div class="habit-name">${(h.habit||'').replace(/_/g,' ')}</div>
            <div class="habit-conf">${Math.round((h.confidence||0)*100)}%</div>
          </div>
          <div class="habit-desc">${h.description||''}</div>
          <div class="habit-freq">${h.frequency||''}</div>
          ${h.counter_suggestion ? `<div class="habit-counter">${h.counter_suggestion}</div>` : ''}
          ${h.counter_opportunity ? '<span class="opportunity-flag">⚡ Exploitável</span>' : ''}
        </div>`).join('')}</div>`
    : '<div class="matchup-placeholder"><div class="placeholder-icon">🦴</div><p>—</p></div>';
}

// ─── Render: Gameplan ─────────────────────────────────────────────────────────
function renderGameplan(data) {
  document.getElementById('gameplan-content').innerHTML = `
    <div class="plans-grid">
      ${renderPlan('a','A', data.plan_a||{})}
      ${renderPlan('b','B', data.plan_b||{})}
      ${renderPlan('c','C', data.plan_c||{})}
    </div>`;

  const rounds = data.round_breakdown || [];
  document.getElementById('round-breakdown').innerHTML = rounds.length
    ? `<div class="rounds-list">${rounds.map(r => {
        const en = (r.energy_level||'medium').toLowerCase();
        return `
          <div class="round-row">
            <div class="round-num">R${r.round}</div>
            <div class="round-content">
              <div class="round-objective">${r.objective||''}</div>
              <div class="round-tactic">${r.primary_tactic||''}</div>
              ${r.alert ? `<div class="round-alert">${r.alert}</div>` : ''}
            </div>
            <div class="round-energy ${en}">${r.energy_level||''}</div>
          </div>`;
      }).join('')}</div>`
    : '';

  const counters = data.specific_counters || [];
  document.getElementById('counters-grid').innerHTML = counters.length
    ? `<div class="counters-list">${counters.map(c => {
        const p = (c.priority||'medium').toLowerCase().split(' ')[0];
        return `
          <div class="counter-card ${p}">
            <div class="counter-priority ${p}">${c.priority||''}</div>
            <div class="counter-habit">${c.opponent_habit||''}</div>
            <div class="counter-cue">${c.cue||''}</div>
            <div class="counter-action">${c.counter_action||''}</div>
            <div class="counter-freq">${c.frequency||''}</div>
          </div>`;
      }).join('')}</div>`
    : '';
}

function renderPlan(key, label, plan) {
  if (!plan?.name) return '';
  const phases = plan.phases
    ? Object.entries(plan.phases).map(([r,v]) => `<div class="round-tactic"><strong>${r}:</strong> ${v}</div>`).join('')
    : '';
  return `
    <div class="plan-card plan-${key}">
      <div class="plan-badge ${key}">Plano ${label}</div>
      <div class="plan-name">${plan.name}</div>
      <div class="plan-trigger"><strong>Gatilho:</strong> ${plan.trigger||plan.key_tactic||''}</div>
      <div class="plan-objective">${plan.objective||''}</div>
      ${phases}
      ${plan.exit_condition ? `<div class="plan-exit">Saída: ${plan.exit_condition}</div>` : ''}
      ${plan.immediate_actions ? `<div class="plan-exit">${(plan.immediate_actions||[]).join(' · ')}</div>` : ''}
    </div>`;
}

// ─── Utils ────────────────────────────────────────────────────────────────────
function fmt(v) {
  if (v == null || v === 'not_available') return '—';
  return typeof v === 'number' ? v.toFixed(2) : String(v);
}
function pct(v) {
  if (v == null || v === 'not_available') return '—';
  return typeof v === 'number' ? `${(v*100).toFixed(0)}%` : String(v);
}
function formatDate(ts) {
  if (!ts) return '—';
  try { return new Date(ts).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}); }
  catch { return ts; }
}

// ─── DATA — Matheus "Sniper" Rocha × Lucas "Boyka" de Araujo ─────────────────

function getDemoFighter() {
  return {
    collection_metadata: {
      timestamp: '2026-06-08T16:00:00Z',
      fight_rounds: 3,
      completeness_score: 0.85,
      data_sources: ['FightMatrix', 'SFT Combat', 'LFA 151 Results', 'Facebook SFT', 'kime.com.br']
    },
    fighter: {
      name: 'Matheus "Sniper" Rocha',
      record: '9-1-0',
      weight_class: 'Lightweight',
      stance: 'Orthodox',
      recent_form: 'W (SFT 56, mai/25)',
      extra_tags: ['#1 SFT Lightweight', '24 anos', '1.80m / env. 1.85m', 'São Bernardo do Campo, SP'],
      fight_history: [
        { result:'WIN',  opponent:'Luís Fernando',       method:'Decisão Unânime',     round:3, event:'SFT Combat 56', date:'Mai/2025' },
        { result:'LOSS', opponent:'Jefferson Nascimento', method:'TKO (punches)',        round:1, event:'LFA 151',       date:'Jan/2023' },
        { result:'WIN',  opponent:'Adriano Santos',       method:'KO (jab)',             round:1, event:'Spartacus 22',  date:'Nov/2022' },
        { result:'WIN',  opponent:'Lucas Biron',          method:'—',                    round:null, event:'Spartacus 17', date:'Out/2022' },
        { result:'WIN',  opponent:'Marcos Brigagao',      method:'Decisão',              round:3, event:'SFT 34',        date:'Abr/2022' },
        { result:'WIN',  opponent:'—',                    method:'—',                    round:null, event:'SFT 46',        date:'2022' },
        { result:'WIN',  opponent:'—',                    method:'—',                    round:null, event:'SFT 45',        date:'2022' },
        { result:'WIN',  opponent:'—',                    method:'—',                    round:null, event:'SFT 28',        date:'2021' },
        { result:'WIN',  opponent:'Nilton Gomes',         method:'—',                    round:null, event:'SFT 25',        date:'2021' },
      ]
    },
    opponent: {
      name: 'Lucas "Boyka" de Araujo',
      record: '6-3-0',
      weight_class: 'Lightweight',
      stance: 'Orthodox',
      recent_form: 'W-L-W-L-L',
      extra_tags: ['100% Finish Rate', '30 anos', 'Refit / Pedro Rizzo', 'Queimados, RJ'],
      fight_history: [
        { result:'WIN',  opponent:'Lucas Escobar',         method:'TKO (Leg Kick)',        round:1, event:'MAC 16',           date:'Out/2025' },
        { result:'LOSS', opponent:'Taffarel Brasil',        method:'Split Decision',        round:3, event:'MAC 13',           date:'Abr/2025' },
        { result:'WIN',  opponent:'Diogo Silva de Souza',   method:'KO/TKO',               round:2, event:'MAC 12',           date:'Fev/2025' },
        { result:'LOSS', opponent:'Marcio Breno Rodrigues', method:'TKO (Punches)',         round:1, event:'Centurion FC 23',  date:'Out/2024' },
        { result:'LOSS', opponent:'Marlon Brito',           method:'TKO (Punches)',         round:1, event:'R1 Fighting Ser. 3',date:'Set/2023' },
        { result:'WIN',  opponent:'Rodrigo Sarmento Moraes',method:'TKO (Punches)',         round:1, event:'Shooto Brazil 118',date:'Jun/2023' },
        { result:'WIN',  opponent:'Thiago Costa',           method:'TKO (Leg Kicks)',       round:1, event:'Spartacus 17',     date:'Out/2022' },
        { result:'WIN',  opponent:'Romario Silva',          method:'TKO',                   round:1, event:'Refit Pro 2',      date:'Mai/2022' },
        { result:'WIN',  opponent:'Ricardo Souza',          method:'TKO (Body Kick+Punches)',round:3, event:'Refit Pro 1',      date:'Jul/2021' },
      ]
    }
  };
}

function getDemoMetrics() {
  return {
    fighter_metrics: {
      primary_stats: {
        win_rate: 0.90,
        finish_rate: 0.67,
        power_index: 0.78,
        estimated_ssa: 0.60,
        estimated_sor: 7.2
      },
      fatigue_projection: {
        base_sor_estimated: 7.2,
        projections: { R1: 7.2, R2: 6.95, R3: 6.37 }
      }
    },
    opponent_metrics: {
      primary_stats: {
        win_rate: 0.67,
        finish_rate: 1.00,
        power_index: 0.82,
        estimated_ssa: 0.58,
        estimated_sor: 6.5
      },
      identified_weaknesses: [
        { dimension: 'chin_durability',        evidence: 'Parado 2x por punches em R1 (Marlon Brito, Marcio Breno)',        severity: 'high',   exploitability: 0.88 },
        { dimension: 'zero_decision_wins',     evidence: 'Única decisão na carreira foi uma DERROTA (Taffarel, Split Dec.)', severity: 'high',   exploitability: 0.82 },
        { dimension: 'mid_late_round_fade',    evidence: 'Todos os wins em R1/R2 — nunca venceu em R3',                     severity: 'medium', exploitability: 0.75 },
      ]
    },
    matchup_comparison: {
      striking_edge:    0.28,
      grappling_edge:   0.05,
      wrestling_edge:   0.12,
      cardio_edge:      0.35,
      experience_edge:  0.30,
    },
    risk_windows: [
      {
        round: 'R1 — 0:00–1:30',
        condition: 'Leg Kick de abertura',
        risk_level: 'HIGH',
        reason: 'Lucas Boyka finalizou Thiago Costa e Lucas Escobar com TKO por leg kick em R1. Padrão claro de abertura com chute na coxa.',
        mitigation: 'Check no primeiro leg kick. Não entregar perna dianteira estática. Mudar distância ao primeiro contato.'
      },
      {
        round: 'R1 — qualquer momento',
        condition: 'Power exchange precoce',
        risk_level: 'MEDIUM',
        reason: 'Boyka tem 100% finish rate. Se conectar combinação limpa antes de cansaço, perigoso.',
        mitigation: 'Não trocação à curta distância sem sair do ângulo. Manter jab longo, controlar distância.'
      }
    ],
    opportunity_windows: [
      {
        round: 'R1 — Após primeiro ataque',
        condition: 'Jab longo pós-leg-kick de Lucas',
        opportunity_level: 'HIGH',
        reason: 'Após o leg kick, Boyka se expõe (escola Pedro Rizzo — kick-and-exit). Janela de counter com jab de Matheus.',
        recommended_action: 'Check + Jab imediato. Matheus nocauteou Adriano Santos com jab — mesma mecânica.'
      },
      {
        round: 'R2/R3',
        condition: 'Volume sustentado em rounds avançados',
        opportunity_level: 'HIGH',
        reason: 'Lucas NUNCA venceu em R3. Único fight que passou de R2 foi uma derrota por Split Dec. Cardio de Matheus validado em Fight of the Year de 3 rounds.',
        recommended_action: 'Aumentar pressão de volume no R2. No R3, Boyka estará em terreno desconhecido — pressão máxima.'
      },
      {
        round: 'Todos os rounds',
        condition: 'Jab com vantagem de envergadura',
        opportunity_level: 'MEDIUM',
        reason: 'Matheus tem 1.85m de envergadura. Boyka não tem dados de envergadura — provavelmente inferior. Vantagem de alcance com jab.',
        recommended_action: 'Criar distância de jab onde Boyka não alcança sem dar passo. Matheus ataca, sai, Boyka nunca chega.'
      }
    ],
    victory_scenarios: [
      { scenario: 'Luta fica no pé (Striking)',       rocha_win_probability: 0.70, confidence_interval: '0.60–0.80', key_condition: 'Matheus controla distância, neutraliza leg kicks, usa jab' },
      { scenario: 'Boyka conecta leg kicks em R1',    rocha_win_probability: 0.35, confidence_interval: '0.22–0.48', key_condition: 'Lucas acumula dano na coxa antes de Matheus se ajustar' },
      { scenario: 'Vai para decisão em 3 rounds',     rocha_win_probability: 0.88, confidence_interval: '0.78–0.95', key_condition: 'Boyka nunca venceu uma decisão — Matheus domina R3' },
      { scenario: 'Matheus finaliza por KO/TKO',      rocha_win_probability: 0.33, confidence_interval: '0.22–0.44', key_condition: 'Jab ou combinação de mão conecta limpo em chin de Boyka' },
    ]
  };
}

function getDemoBio() {
  return {
    opponent_biomechanics: {
      fighter: 'Lucas "Boyka" de Araujo',
      source_note: 'Inferido via análise de padrão de 9 lutas + escola de treinamento (Pedro Rizzo / Refit Pro Fighters)',
      identified_habits: [
        {
          habit: 'leg_kick_opening_sequence',
          description: 'Abre todo combate com leg kick low/mid na perna dianteira do oponente. Escola Pedro Rizzo — chute no início para impor ritmo e minar base do adversário.',
          frequency: '2/9 lutas encerradas por TKO leg kick em R1. Padrão identificado em Spartacus 17 e MAC 16.',
          confidence: 0.88,
          counter_opportunity: true,
          counter_suggestion: 'Check no primeiro contato + jab imediato de saída. Não expor perna dianteira estática. Matheus deve mudar o ângulo após o check.'
        },
        {
          habit: 'high_early_tempo_fade',
          description: 'Vem com pressão máxima nos primeiros 90 segundos. Se não finalizar em R1/R2, ritmo cai drasticamente — único fight que passou de R2 foi uma derrota.',
          frequency: '7 de 9 finishes em R1 ou R2. 0 vitórias em R3 na carreira.',
          confidence: 0.92,
          counter_opportunity: true,
          counter_suggestion: 'Sobreviver ao R1 com movimentação e defesa. A cada round que passa, a vantagem de Matheus aumenta exponencialmente.'
        },
        {
          habit: 'chin_exposure_on_power_shots',
          description: 'Ao tentar o knockout com combinação pesada, abre o queixo. Parado 2x por socos em R1 (Marlon Brito e Marcio Breno) — indica que quando sobrecarrega no ataque, fica vulnerável ao counter.',
          frequency: '2 knockouts sofridos por punches em R1 de 3 derrotas.',
          confidence: 0.85,
          counter_opportunity: true,
          counter_suggestion: 'Deixar Boyka atacar — criar ângulo, sair e counter com jab ou left hook no contra-tempo. Matheus nocauteou com jab (Adriano Santos) — a mesma mecânica funciona aqui.'
        },
        {
          habit: 'kick_and_exit_pattern',
          description: 'Após leg kick, recua para resetar a distância (padrão Muay Thai clássico / escola Rizzo). Cria janela de 0.4–0.6s durante o recuo.',
          frequency: 'Observado em múltiplos highlights — padrão de combate Muay Thai documentado.',
          confidence: 0.78,
          counter_opportunity: true,
          counter_suggestion: 'Perseguir durante o recuo com jab de avanço. Não deixar Boyka resetar — pressão imediata após cada leg kick dele.'
        },
        {
          habit: 'zero_decision_game',
          description: 'NUNCA ganhou uma decisão na carreira. Único fight de decisão terminou em derrota (Split Decision, Taffarel Brasil, MAC 13, Abr/2025). Psicologicamente preparado apenas para finishes.',
          frequency: '6/6 vitórias por finish. 1 derrota por decisão.',
          confidence: 0.95,
          counter_opportunity: true,
          counter_suggestion: 'Estratégia de jogo longo. Acumular pontos, não arriscar. Matheus já provou que sustenta 3 rounds (SFT 56 Fight of the Year). Boyka estará em pânico em R3.'
        }
      ]
    }
  };
}

function getDemoGameplan() {
  return {
    plan_a: {
      name: 'Controle de Distância + Jab',
      trigger: 'Luta começa — ativar de imediato',
      objective: 'Usar envergadura superior para dominar com jab longo. Checar leg kicks, não trocar no power game. Ir para R3 onde Boyka nunca ganhou.',
      phases: {
        R1: 'CHECK em todo leg kick. Jab longo após cada check. Mover perna dianteira — nunca estática. Sobreviver com inteligência.',
        R2: 'Aumentar volume. Boyka começa a perder o padrão de abertura. Usar combinações curtas e SAI DO ÂNGULO. Controlar o centro.',
        R3: 'PRESSÃO MÁXIMA. Boyka está em território desconhecido. Volume sustentado. Matheus já fez isso no SFT 56 — repetir.'
      },
      exit_condition: 'Se 3+ leg kicks conectarem sem defesa → Plano B'
    },
    plan_b: {
      name: 'Trocação de Punhos Diretos',
      trigger: 'Se leg kicks de Boyka começarem a acumular dano',
      objective: 'Entrar na distância de punhos onde Boyka perde vantagem de chute — e onde seu queixo já falhou 2x.',
      key_tactic: 'Encurtar distância, clínch work, quebrar o ritmo de Boyka. Na distância curta, a vantagem de leg kick dele desaparece. Jab no corpo para baixar as mãos, direito no queixo.'
    },
    plan_c: {
      name: 'Emergency: Gestão de Dano Acumulado',
      trigger: 'Se coxas comprometidas por leg kicks consecutivos — cojeio ou perda de base',
      objective: 'Mudar de stance (southpaw), proteger a perna danificada, usar clinch para recuperar.',
      immediate_actions: [
        'Mudar stance para southpaw imediatamente',
        'Pedir clinch — referee vai separar e Boyka perde momentum',
        'Corner stoppage se mobilidade for zero'
      ]
    },
    round_breakdown: [
      {
        round: 1,
        objective: 'Sobreviver e estudar',
        energy_level: 'HIGH',
        primary_tactic: 'CHECK em todo leg kick. Jab longo de saída. Movimento lateral constante — nunca linha reta. Não trocação de poder em R1.',
        alert: '⚠️ Primeiros 90 segundos são MÁXIMO RISCO. Boyka veio para finalizar cedo. Mover, checar, não trocar.'
      },
      {
        round: 2,
        objective: 'Assumir o controle',
        energy_level: 'HIGH',
        primary_tactic: 'Volume maior. Boyka já passou do pico. Jab constante, combinações de 2-3 e saída de ângulo. Usar direito no corpo para abrir cabeça.',
        alert: 'Boyka pode tentar "all-in" por sentir que está perdendo. Manter defesa — não se empolgar.'
      },
      {
        round: 3,
        objective: 'Fechar com dominância',
        energy_level: 'MEDIUM',
        primary_tactic: 'Pressão de volume sustentada. Boyka NUNCA esteve neste round ganhando. Explorar o pânico psicológico — aumentar ritmo gradualmente.',
        alert: 'Se placar apertado, ir buscar o finish com KO de jab (arma confirmada). Boyka cansa e abre cabeça.'
      }
    ],
    specific_counters: [
      {
        opponent_habit: 'Leg Kick de Abertura (padrão Pedro Rizzo)',
        cue: 'Boyka dá passo cruzado e abaixa o peso no lado do leg kick',
        counter_action: 'CHECK com joelho + jab imediato de avanço durante o recuo dele. Janela: 0.4s.',
        frequency: 'Primeiros 90s de cada round',
        priority: 'CRITICAL'
      },
      {
        opponent_habit: 'Combinação pesada com chin exposto',
        cue: 'Boyka avança com head down tentando o knockout — overcommits',
        counter_action: 'Criar ângulo lateral + jab de counter no queixo. Matheus já nocauteou com jab (Adriano Santos). Mesmo mecanismo.',
        frequency: 'Ocorre quando Boyka sente que está perdendo o ritmo (tipicamente R2)',
        priority: 'HIGH'
      },
      {
        opponent_habit: 'Recuo após leg kick (kick-and-exit)',
        cue: 'Após o leg kick, Boyka dá passo para trás para resetar a distância',
        counter_action: 'Perseguir durante o recuo com jab de avanço. Não deixar Boyka respirar — pressão imediata.',
        frequency: 'Após cada leg kick',
        priority: 'HIGH'
      },
      {
        opponent_habit: 'Fade em rounds avançados',
        cue: 'Se luta vai para R3: Boyka nunca ganhou em R3. Ritmo cai, postura abre.',
        counter_action: 'Aumentar volume no R3. Forçar trocação de volume onde Boyka nunca sobreviveu.',
        frequency: 'R3 completo',
        priority: 'MEDIUM'
      }
    ]
  };
}
