/**
 * MMIA — MMA Intelligence Analysis
 * Frontend Application — Matheus "Sniper" Rocha × Lucas "Boyka" de Araujo
 * Design: Apple HIG · Dark Mode · Dark Blue Secondary
 *
 * Interaction principles (Apple SKILL.md):
 *  - Respond on pointer-down, not on release
 *  - Animate from current value (never hard-cut)
 *  - Spring timing: cubic-bezier(0.16, 1, 0.3, 1) for entrances
 *  - Stagger siblings for spatial consistency
 *  - IntersectionObserver for scroll-driven entrance (not just fade — scale+translate)
 *  - Reduced-motion: cross-fade only, no translate/scale
 */

'use strict';

/* ─── State ──────────────────────────────────────────────────────────────── */
const state = {
  fighterData:       null,
  biomechanicalData: null,
  metricsData:       null,
  gameplanData:      null,
};

/* ─── Init ───────────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  loadDemo();
  initScrollAnimations();
  initPointerFeedback();
  initNavActiveState();
});

/* ─── Reduced motion query ───────────────────────────────────────────────── */
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ─── Scroll-driven entrance (Apple: material arrives, not just fades) ───── */
function initScrollAnimations() {
  // Sections start invisible; observer triggers the materialIn animation
  const sections = document.querySelectorAll('.section');
  sections.forEach(el => {
    el.style.opacity = '0';
    // Reset the CSS animation so we can replay it on scroll
    el.style.animation = 'none';
  });

  if (!('IntersectionObserver' in window)) {
    // Fallback: just show everything
    sections.forEach(el => { el.style.opacity = '1'; });
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry, i) => {
        if (!entry.isIntersecting) return;

        const el = entry.target;
        // Stagger siblings that arrive together
        const delay = i * 40; // ms

        if (prefersReducedMotion()) {
          // Reduced motion: simple cross-fade, no translate
          el.style.transition = `opacity 200ms ease ${delay}ms`;
          el.style.opacity = '1';
        } else {
          // Apple material entrance: scale + translate + blur animate together
          el.style.animation = `none`;
          el.style.opacity = '0';
          el.style.transform = 'translateY(14px) scale(0.99)';
          el.style.transition = 'none';

          // Force reflow so the reset takes effect before we animate
          // eslint-disable-next-line no-unused-expressions
          el.offsetHeight;

          el.style.transition = [
            `opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
            `transform 0.45s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
          ].join(', ');
          el.style.opacity = '1';
          el.style.transform = 'translateY(0) scale(1)';
        }

        observer.unobserve(el);
      });
    },
    { threshold: 0.06, rootMargin: '0px 0px -40px 0px' }
  );

  sections.forEach(el => observer.observe(el));
}

/* ─── Pointer-down feedback (Apple: respond instantly on press) ──────────── */
function initPointerFeedback() {
  // Any element with data-interactive or these selectors gets instant press feedback
  const selectors = '.nav-link, .btn-primary, .btn-secondary, .metric-card, .scenario-card, .habit-card, .plan-card, .round-row, .counter-card, .window-card, .fighter-card';

  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest(selectors);
    if (!el || prefersReducedMotion()) return;

    // Instant visual response on press — never wait for click/release
    el.dataset.pressing = '1';
    applyPressState(el);
  }, { passive: true });

  // Release: spring back (bounce feel)
  const releaseHandler = (e) => {
    const el = e.target.closest(selectors);
    if (!el || !el.dataset.pressing) return;
    delete el.dataset.pressing;
    releasePressState(el);
  };

  document.addEventListener('pointerup',     releaseHandler, { passive: true });
  document.addEventListener('pointercancel', releaseHandler, { passive: true });
  // Also release if pointer leaves while pressed
  document.addEventListener('pointerleave',  releaseHandler, { passive: true });
}

function applyPressState(el) {
  // Scale on press — like a physical button compressing
  const scale = el.matches('.fighter-card, .plan-card, .scenario-card, .habit-card') ? 0.985 : 0.96;
  el.style.transition = 'transform 80ms cubic-bezier(0.25, 0.46, 0.45, 0.94)';
  el.style.transform  = `scale(${scale})`;
}

function releasePressState(el) {
  // Spring back with slight overshoot (bounce) — Apple's "damping ~0.8, response 0.3"
  el.style.transition = 'transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1)';
  el.style.transform  = '';
  // Clean up inline transition after it settles so CSS hover rules take over
  setTimeout(() => {
    if (!el.dataset.pressing) el.style.transition = '';
  }, 420);
}

/* ─── Nav: update active link on scroll ─────────────────────────────────── */
function initNavActiveState() {
  const links   = document.querySelectorAll('.nav-link[href^="#"]');
  const targets = [...links].map(l => document.querySelector(l.getAttribute('href'))).filter(Boolean);

  if (!('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        links.forEach(l => {
          const isActive = l.getAttribute('href') === `#${id}`;
          l.classList.toggle('active', isActive);
          l.setAttribute('aria-current', isActive ? 'page' : 'false');
        });
      });
    },
    { threshold: 0.35 }
  );

  targets.forEach(t => io.observe(t));
}

/* ─── File Input ──────────────────────────────────────────────────────────── */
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
    renderFightHistory(data);
  } else if (filename.includes('biomechanical') || data.fighter_biomechanics || data.opponent_biomechanics) {
    state.biomechanicalData = data;
    renderBiomechanical(data);
  } else if (filename.includes('metrics') || data.matchup_comparison) {
    state.metricsData = data;
    renderMetrics(data);
  } else if (filename.includes('gameplan') || data.plan_a) {
    state.gameplanData = data;
    renderGameplan(data);
  } else {
    alert('Tipo não reconhecido. Use: fighter-data.json, biomechanical-analysis.json, fighter-metrics.json ou gameplan.json');
  }
}

/* ─── Auto-load demo data ────────────────────────────────────────────────── */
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

/* ─── Render: Fighter Header ─────────────────────────────────────────────── */
function renderFighterHeader(data) {
  const f = data.fighter;
  const o = data.opponent;

  setTextContent('fighter-name',   f.name);
  setTextContent('fighter-record', f.record);
  setTextContent('fighter-weight', f.weight_class);
  setTextContent('fighter-stance', f.stance);
  setTextContent('fighter-form',   `Forma recente: ${f.recent_form}`);

  setTextContent('opponent-name',   o.name);
  setTextContent('opponent-record', o.record);
  setTextContent('opponent-weight', o.weight_class);
  setTextContent('opponent-stance', o.stance);
  setTextContent('opponent-form',   `Forma recente: ${o.recent_form}`);

  setTextContent('rounds-badge',   `${data.collection_metadata?.fight_rounds || 3}R`);
  setTextContent('analysis-date', formatDate(data.collection_metadata?.timestamp));

  // Append extra tag pills (avoid duplicates on re-render)
  appendMetaPills('fighter-meta', f.extra_tags || []);
  appendMetaPills('opponent-meta', o.extra_tags || []);
}

function setTextContent(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function appendMetaPills(containerId, tags) {
  const container = document.getElementById(containerId);
  if (!container) return;
  // Remove any previously appended extra pills (keep the first two: weight, stance)
  const extras = container.querySelectorAll('.meta-pill.extra');
  extras.forEach(e => e.remove());
  tags.forEach(t => {
    const el = document.createElement('span');
    el.className = 'meta-pill extra';
    el.textContent = t;
    container.appendChild(el);
  });
}

/* ─── Render: Fight History ──────────────────────────────────────────────── */
function renderFightHistory(data) {
  const fh = document.getElementById('fighter-history');
  const oh = document.getElementById('opponent-history');
  if (!fh || !oh) return;

  fh.innerHTML = renderHistoryTable(data.fighter.fight_history || []);
  oh.innerHTML = renderHistoryTable(data.opponent.fight_history || []);
}

function renderHistoryTable(fights) {
  if (!fights.length) return '<p style="color:var(--text-3);padding:12px 16px;font-size:13px;">Sem dados disponíveis</p>';

  const rows = fights.map(f => {
    const cls = f.result === 'WIN' ? 'win' : f.result === 'LOSS' ? 'loss' : 'draw';
    return `
      <tr>
        <td><span class="result-badge ${cls}">${f.result}</span></td>
        <td class="td-name">${esc(f.opponent)}</td>
        <td class="td-method">${esc(f.method)}</td>
        <td class="td-rd">${f.round ? 'R' + f.round : '—'}</td>
        <td class="td-event">${esc(f.event)}</td>
        <td class="td-date">${esc(f.date || '')}</td>
      </tr>`;
  }).join('');

  return `
    <table class="history-table" role="table" aria-label="Histórico de lutas">
      <thead>
        <tr>
          <th scope="col"></th>
          <th scope="col">Oponente</th>
          <th scope="col">Método</th>
          <th scope="col">Rd</th>
          <th scope="col">Evento</th>
          <th scope="col">Data</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

/* ─── Render: Metrics ────────────────────────────────────────────────────── */
function renderMetrics(data) {
  const fm = data.fighter_metrics?.primary_stats  || {};
  const om = data.opponent_metrics?.primary_stats || {};
  const mc = data.matchup_comparison || {};

  /* ── Metric cards ── */
  const metrics = [
    { label: 'Win Rate',     f: pct(fm.win_rate),      o: pct(om.win_rate),      edge: mc.striking_edge },
    { label: 'Finish Rate',  f: pct(fm.finish_rate),   o: pct(om.finish_rate),   edge: mc.striking_edge },
    { label: 'Power Index',  f: fmt(fm.power_index),   o: fmt(om.power_index),   edge: mc.striking_edge },
    { label: 'SOR Estimado', f: fmt(fm.estimated_sor), o: fmt(om.estimated_sor), edge: mc.cardio_edge   },
  ];

  const grid = document.getElementById('matchup-grid');
  if (grid) {
    grid.innerHTML = metrics.map(m => {
      const edgeClass = !m.edge ? 'neu' : m.edge > 0 ? 'pos' : 'neg';
      const edgeLabel = !m.edge
        ? 'NEUTRO'
        : m.edge > 0
          ? `+${(m.edge * 100).toFixed(0)} Rocha`
          : `+${(Math.abs(m.edge) * 100).toFixed(0)} Boyka`;
      return `
        <div class="metric-card" role="listitem" tabindex="0" aria-label="${m.label}: Rocha ${m.f}, Boyka ${m.o}">
          <div class="metric-label">${esc(m.label)}</div>
          <div class="metric-values">
            <span class="metric-val blue" aria-label="Rocha: ${m.f}">${m.f}</span>
            <span class="metric-edge ${edgeClass}">${esc(edgeLabel)}</span>
            <span class="metric-val red"  aria-label="Boyka: ${m.o}">${m.o}</span>
          </div>
        </div>`;
    }).join('');
  }

  /* ── Edge bars ── */
  const dims = [
    { label: 'Striking',    edge: mc.striking_edge    },
    { label: 'Grappling',   edge: mc.grappling_edge   },
    { label: 'Wrestling',   edge: mc.wrestling_edge   },
    { label: 'Cardio',      edge: mc.cardio_edge      },
    { label: 'Experiência', edge: mc.experience_edge  },
  ];
  const edgeChart = document.getElementById('edge-chart');
  if (edgeChart) {
    edgeChart.innerHTML = dims.map(d => {
      const e      = d.edge || 0;
      const abs    = Math.min(Math.abs(e) * 100, 50);
      const isBlue = e >= 0;
      const lbl    = e > 0 ? 'Rocha' : e < 0 ? 'Boyka' : 'Neutro';
      return `
        <div class="edge-row" role="img" aria-label="${d.label}: ${lbl}">
          <div class="edge-label">${esc(d.label)}</div>
          <div class="edge-bar-track" aria-hidden="true">
            <div class="edge-center"></div>
            <div class="edge-bar-fill ${isBlue ? 'blue' : 'red'}" style="width:0%" data-target="${abs}%"></div>
          </div>
          <div class="edge-label right">${esc(lbl)}</div>
        </div>`;
    }).join('');

    // Animate bars on next frame so CSS transition fires (start from 0, then set target)
    requestAnimationFrame(() => {
      edgeChart.querySelectorAll('.edge-bar-fill[data-target]').forEach(bar => {
        const target = bar.dataset.target;
        requestAnimationFrame(() => { bar.style.width = target; });
      });
    });
  }

  /* ── Fatigue bars ── */
  const fp     = data.fighter_metrics?.fatigue_projection?.projections || {};
  const rounds = Object.keys(fp);
  const fchart = document.getElementById('fatigue-chart');
  if (rounds.length && fchart) {
    const maxVal  = Math.max(...rounds.map(r => fp[r]));
    const baseVal = data.fighter_metrics?.fatigue_projection?.base_sor_estimated || maxVal;

    fchart.innerHTML = `
      <div class="fatigue-row">
        <div class="fatigue-header">
          <span style="color:var(--blue-bright)">● Matheus Rocha</span>
          <span style="color:var(--text-3)">Projeção de output ofensivo por round</span>
        </div>
        <div class="fatigue-bars" aria-label="Barras de fadiga">
          ${rounds.map(r => {
            const v = fp[r];
            const h = Math.round((v / maxVal) * 84);
            const p = Math.round((v / baseVal) * 100);
            return `
              <div class="fatigue-bar-col" aria-label="${r}: ${p}%">
                <div class="fatigue-pct">${p}%</div>
                <div class="fatigue-bar blue-bar" style="height:0px" data-target="${h}px"></div>
                <div class="fatigue-round-label">${esc(r)}</div>
              </div>`;
          }).join('')}
        </div>
      </div>`;

    // Animate heights after render (spring ease-out)
    requestAnimationFrame(() => {
      fchart.querySelectorAll('.fatigue-bar[data-target]').forEach((bar, i) => {
        const target = bar.dataset.target;
        setTimeout(() => {
          bar.style.transition = `height 0.6s cubic-bezier(0.16, 1, 0.3, 1)`;
          bar.style.height = target;
        }, i * 60); // stagger each bar
      });
    });
  }

  /* ── Risk windows ── */
  const risks    = data.risk_windows || [];
  const riskEl   = document.getElementById('risk-windows');
  if (riskEl) {
    riskEl.innerHTML = risks.length
      ? risks.map(r => `
          <div class="window-card ${(r.risk_level || '').toLowerCase()}" role="article">
            <div class="window-round">
              <span class="badge">${esc(r.round || '—')}</span>
              <span style="color:var(--red)">${esc(r.risk_level || '')}</span>
            </div>
            <div class="window-condition">${esc(r.condition || '')}</div>
            <div class="window-reason">${esc(r.reason || '')}</div>
            ${r.mitigation ? `<div class="window-action">${esc(r.mitigation)}</div>` : ''}
          </div>`).join('')
      : '<div class="matchup-placeholder"><div class="placeholder-icon" aria-hidden="true">✅</div><p>Sem alertas críticos identificados.</p></div>';
  }

  /* ── Opportunity windows ── */
  const opps  = data.opportunity_windows || [];
  const oppEl = document.getElementById('opp-windows');
  if (oppEl) {
    oppEl.innerHTML = opps.length
      ? opps.map(o => `
          <div class="window-card opp" role="article">
            <div class="window-round">
              <span class="badge">${esc(o.round || '—')}</span>
              <span style="color:var(--blue-bright)">${esc(o.opportunity_level || '')}</span>
            </div>
            <div class="window-condition">${esc(o.condition || '')}</div>
            <div class="window-reason">${esc(o.reason || '')}</div>
            ${o.recommended_action ? `<div class="window-action">${esc(o.recommended_action)}</div>` : ''}
          </div>`).join('')
      : '<div class="matchup-placeholder"><div class="placeholder-icon" aria-hidden="true">🎯</div><p>—</p></div>';
  }

  /* ── Victory scenarios ── */
  const scenarios = data.victory_scenarios || [];
  const scenEl    = document.getElementById('scenarios-grid');
  if (scenEl) {
    scenEl.innerHTML = scenarios.map(s => {
      const prob   = s.rocha_win_probability || 0;
      const pctVal = Math.round(prob * 100);
      const cls    = pctVal >= 65 ? 'high' : pctVal >= 45 ? 'mid' : 'low';
      const barCls = pctVal >= 65 ? 'high-bar' : pctVal >= 45 ? '' : 'low-bar';
      return `
        <div class="scenario-card" role="listitem" tabindex="0"
             aria-label="${(s.scenario || '').replace(/_/g, ' ')}: ${pctVal}% de vitória">
          <div class="scenario-name">${esc((s.scenario || '').replace(/_/g, ' '))}</div>
          <div class="scenario-prob ${cls}">${pctVal}%</div>
          <div class="scenario-bar">
            <div class="scenario-bar-fill ${barCls}" style="width:0%" data-target="${pctVal}%"></div>
          </div>
          <div class="scenario-interval">IC: ${esc(s.confidence_interval || '—')}</div>
          ${s.key_condition ? `<div class="scenario-condition">${esc(s.key_condition)}</div>` : ''}
        </div>`;
    }).join('');

    requestAnimationFrame(() => {
      scenEl.querySelectorAll('.scenario-bar-fill[data-target]').forEach((bar, i) => {
        const target = bar.dataset.target;
        setTimeout(() => {
          bar.style.transition = 'width 0.7s cubic-bezier(0.16, 1, 0.3, 1)';
          bar.style.width = target;
        }, i * 80);
      });
    });
  }
}

/* ─── Render: Biomechanical ──────────────────────────────────────────────── */
function renderBiomechanical(data) {
  const habits = data.opponent_biomechanics?.identified_habits || [];
  const el     = document.getElementById('habits-grid');
  if (!el) return;

  el.innerHTML = habits.length
    ? `<div class="habits-list">${habits.map(h => `
        <div class="habit-card" tabindex="0" role="article"
             aria-label="Hábito: ${esc((h.habit || '').replace(/_/g, ' '))}. Confiança: ${Math.round((h.confidence || 0) * 100)}%">
          <div class="habit-header">
            <div class="habit-name">${esc((h.habit || '').replace(/_/g, ' '))}</div>
            <div class="habit-conf" aria-label="Confiança">${Math.round((h.confidence || 0) * 100)}%</div>
          </div>
          <div class="habit-desc">${esc(h.description || '')}</div>
          <div class="habit-freq">${esc(h.frequency || '')}</div>
          ${h.counter_suggestion ? `<div class="habit-counter">${esc(h.counter_suggestion)}</div>` : ''}
          ${h.counter_opportunity ? '<span class="opportunity-flag" aria-label="Exploitável">⚡ Exploitável</span>' : ''}
        </div>`).join('')}</div>`
    : '<div class="matchup-placeholder"><div class="placeholder-icon" aria-hidden="true">🦴</div><p>Importar biomechanical-analysis.json</p></div>';
}

/* ─── Render: Gameplan ───────────────────────────────────────────────────── */
function renderGameplan(data) {
  const gpEl = document.getElementById('gameplan-content');
  if (gpEl) {
    gpEl.innerHTML = `
      <div class="plans-grid">
        ${renderPlan('a', 'A', data.plan_a || {})}
        ${renderPlan('b', 'B', data.plan_b || {})}
        ${renderPlan('c', 'C', data.plan_c || {})}
      </div>`;
  }

  /* ── Round breakdown ── */
  const rounds  = data.round_breakdown || [];
  const roundEl = document.getElementById('round-breakdown');
  if (roundEl) {
    roundEl.innerHTML = rounds.length
      ? `<div class="rounds-list">${rounds.map(r => {
          const en = (r.energy_level || 'medium').toLowerCase();
          return `
            <div class="round-row" tabindex="0" role="article" aria-label="Round ${r.round}: ${esc(r.objective || '')}">
              <div class="round-num" aria-hidden="true">R${r.round}</div>
              <div class="round-content">
                <div class="round-objective">${esc(r.objective || '')}</div>
                <div class="round-tactic">${esc(r.primary_tactic || '')}</div>
                ${r.alert ? `<div class="round-alert">${esc(r.alert)}</div>` : ''}
              </div>
              <div class="round-energy ${en}">${esc(r.energy_level || '')}</div>
            </div>`;
        }).join('')}</div>`
      : '';
  }

  /* ── Specific counters ── */
  const counters  = data.specific_counters || [];
  const counterEl = document.getElementById('counters-grid');
  if (counterEl) {
    counterEl.innerHTML = counters.length
      ? `<div class="counters-list">${counters.map(c => {
          const p = (c.priority || 'medium').toLowerCase().split(' ')[0];
          return `
            <div class="counter-card ${p}" tabindex="0" role="article"
                 aria-label="Counter: ${esc(c.opponent_habit || '')}. Prioridade: ${esc(c.priority || '')}">
              <div class="counter-priority ${p}">${esc(c.priority || '')}</div>
              <div class="counter-habit">${esc(c.opponent_habit || '')}</div>
              <div class="counter-cue">${esc(c.cue || '')}</div>
              <div class="counter-action">${esc(c.counter_action || '')}</div>
              <div class="counter-freq">${esc(c.frequency || '')}</div>
            </div>`;
        }).join('')}</div>`
      : '';
  }
}

function renderPlan(key, label, plan) {
  if (!plan?.name) return '';
  const phases = plan.phases
    ? Object.entries(plan.phases).map(([r, v]) =>
        `<div class="round-tactic"><strong style="color:var(--text-2)">${esc(r)}:</strong> ${esc(v)}</div>`
      ).join('')
    : '';
  return `
    <div class="plan-card plan-${key}" tabindex="0" role="article" aria-label="Plano ${label}: ${esc(plan.name)}">
      <div class="plan-badge ${key}">Plano ${label}</div>
      <div class="plan-name">${esc(plan.name)}</div>
      <div class="plan-trigger"><strong>Gatilho:</strong> ${esc(plan.trigger || plan.key_tactic || '')}</div>
      <div class="plan-objective">${esc(plan.objective || '')}</div>
      ${phases}
      ${plan.exit_condition
        ? `<div class="plan-exit">Saída: ${esc(plan.exit_condition)}</div>`
        : ''}
      ${plan.immediate_actions
        ? `<div class="plan-exit">${plan.immediate_actions.map(esc).join(' · ')}</div>`
        : ''}
    </div>`;
}

/* ─── Utils ──────────────────────────────────────────────────────────────── */
function fmt(v) {
  if (v == null || v === 'not_available') return '—';
  return typeof v === 'number' ? v.toFixed(2) : String(v);
}

function pct(v) {
  if (v == null || v === 'not_available') return '—';
  return typeof v === 'number' ? `${(v * 100).toFixed(0)}%` : String(v);
}

function formatDate(ts) {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return ts;
  }
}

/** Escape HTML to prevent XSS when injecting user/data strings */
function esc(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#39;');
}

/* ─── Demo Data ──────────────────────────────────────────────────────────── */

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
        { result:'WIN',  opponent:'Luís Fernando',        method:'Decisão Unânime',        round:3,    event:'SFT Combat 56',       date:'Mai/2025' },
        { result:'LOSS', opponent:'Jefferson Nascimento',  method:'TKO (punches)',           round:1,    event:'LFA 151',             date:'Jan/2023' },
        { result:'WIN',  opponent:'Adriano Santos',        method:'KO (jab)',                round:1,    event:'Spartacus 22',        date:'Nov/2022' },
        { result:'WIN',  opponent:'Lucas Biron',           method:'—',                       round:null, event:'Spartacus 17',        date:'Out/2022' },
        { result:'WIN',  opponent:'Marcos Brigagao',       method:'Decisão',                 round:3,    event:'SFT 34',              date:'Abr/2022' },
        { result:'WIN',  opponent:'—',                     method:'—',                       round:null, event:'SFT 46',              date:'2022'     },
        { result:'WIN',  opponent:'—',                     method:'—',                       round:null, event:'SFT 45',              date:'2022'     },
        { result:'WIN',  opponent:'—',                     method:'—',                       round:null, event:'SFT 28',              date:'2021'     },
        { result:'WIN',  opponent:'Nilton Gomes',          method:'—',                       round:null, event:'SFT 25',              date:'2021'     },
      ]
    },
    opponent: {
      name: 'Dioginis "Overeem" Souza',
      record: '12-7-0',
      weight_class: 'Lightweight',
      stance: 'Orthodox',
      recent_form: 'L-L-W-L-W',
      extra_tags: ['Power Lotus Team', '155 lbs', '63% Sub Rate', 'Submission Specialist'],
      fight_history: [
        { result:'LOSS', opponent:'Luan Santiago',           method:'Decision (Unanimous)',    round:3, event:'FMS Fight Night 3',    date:'Abr/2024' },
        { result:'LOSS', opponent:'Luis Fernando',           method:'Decision (Unanimous)',    round:3, event:'SFT 40',               date:'Mar/2023' },
        { result:'WIN',  opponent:'Claudiere Freitas',       method:'Sub (Triangle Choke)',    round:2, event:'Thunder Fight 41',     date:'Fev/2023' },
        { result:'LOSS', opponent:'Estabili Amato',          method:'TKO (Punches)',           round:2, event:'SFT 9',                date:'Jan/2019' },
        { result:'WIN',  opponent:'Esteban Bonaveri',        method:'Sub (Heel Hook)',         round:2, event:'The One Real Combat',  date:'Dez/2017' },
        { result:'LOSS', opponent:'Gustavo Efron',           method:'Decision (Split)',        round:3, event:'Aspera FC 49',         date:'Fev/2017' },
        { result:'LOSS', opponent:'Rasul Mirzaev',           method:'TKO (Punches)',           round:1, event:'EFN 50',               date:'Jun/2016' },
        { result:'WIN',  opponent:'Claudiere Freitas',       method:'Sub (Armbar)',            round:1, event:'Imortal FC 3',         date:'Mar/2016' },
        { result:'WIN',  opponent:'Renan Romes da Silva',    method:'TKO (Punches)',           round:1, event:'Jungle Fight 80',      date:'Ago/2015' },
        { result:'WIN',  opponent:'Klebio Ramos',            method:'Sub (Triangle Choke)',    round:2, event:'Thunder Fight 2',      date:'Dez/2014' },
      ]
    }
  };
}

function getDemoMetrics() {
  return {
    fighter_metrics: {
      primary_stats: {
        win_rate: 0.90, finish_rate: 0.67, power_index: 0.78, estimated_ssa: 0.60, estimated_sor: 7.2
      },
      fatigue_projection: {
        base_sor_estimated: 7.2,
        projections: { R1: 7.2, R2: 6.95, R3: 6.37 }
      }
    },
    opponent_metrics: {
      primary_stats: {
        win_rate: 0.63, finish_rate: 0.83, power_index: 0.68, estimated_ssa: 0.52, estimated_sor: 5.8
      },
      identified_weaknesses: [
        { dimension: 'striking_defense',       evidence: '3 derrotas por TKO/punches (Rasul Mirzaev R1, Estabili Amato R2, Luan Santiago decisão)',      severity: 'high',   exploitability: 0.85 },
        { dimension: 'recent_form_decline',    evidence: '2 derrotas consecutivas por decisão (Luis Fernando SFT 40, Luan Santiago FMS). Perdeu ritmo.', severity: 'high',   exploitability: 0.82 },
        { dimension: 'level_of_competition',   evidence: 'Adversários regionais. Único fight internacional = derrota R1 TKO (Rasul Mirzaev EFN 50)',     severity: 'medium', exploitability: 0.78 },
        { dimension: 'striking_volume_low',    evidence: 'Finishes por submission (8 de 12). Baixo volume de striking — busca clinch/chão rapidamente',  severity: 'medium', exploitability: 0.72 },
      ]
    },
    matchup_comparison: {
      striking_edge:   0.42,
      grappling_edge:  -0.18,
      wrestling_edge:   0.22,
      cardio_edge:      0.45,
      experience_edge:  0.38,
    },
    risk_windows: [
      {
        round: 'R1 — Primeiros 2 minutos',
        condition: 'Tentativa de clinch/takedown precoce',
        risk_level: 'MEDIUM',
        reason: 'Dioginis é submission specialist (8 de 12 wins por sub). Armbar/Triangle são armas primárias. Se conseguir levar pro chão cedo, perigoso.',
        mitigation: 'Manter distância de striking. Sprawl defense forte. Não aceitar clinch — quebrar imediatamente com joelhadas no corpo e sair.'
      },
      {
        round: 'Todos os rounds — ground game',
        condition: 'Se luta vai para o chão',
        risk_level: 'HIGH',
        reason: 'Dioginis tem 8 finalizações por submission (Triangle x3, Armbar x3, Heel Hook, RNC). Guarda perigosa — finalizador oportunista.',
        mitigation: 'Não engajar no jogo de chão. Se derrubar, manter controle top position, GnP agressivo. NUNCA entrar na guarda dele.'
      }
    ],
    opportunity_windows: [
      {
        round: 'R1 — Durante tentativa de clinch',
        condition: 'Joelhadas no corpo quando Dioginis tenta fechar distância',
        opportunity_level: 'HIGH',
        reason: 'Dioginis busca clinch/takedown como entrada primária. Quando fecha distância, fica exposto a joelhadas — defesa de striking fraca (3 TKOs sofridos).',
        recommended_action: 'Manter distância. Quando ele tentar fechar, lançar joelhada no plexo solar. Sair do ângulo imediatamente após.'
      },
      {
        round: 'R2/R3',
        condition: 'Volume de striking sustentado',
        opportunity_level: 'HIGH',
        reason: 'Dioginis perdeu 2 decisões consecutivas (Luis Fernando SFT 40, Luan Santiago FMS). Não aguenta volume de striking — cardio inferior ao de Matheus.',
        recommended_action: 'Evitar chão completamente. Manter no striking. Aumentar volume no R2/R3. Forçar trocação onde Dioginis não prospera.'
      },
      {
        round: 'Todos os rounds',
        condition: 'Jab longo + movimentação lateral',
        opportunity_level: 'MEDIUM',
        reason: 'Matheus tem vantagem de alcance e striking superior. Dioginis precisa fechar distância para submissions — se Matheus controla range, domina.',
        recommended_action: 'Jab constante. Circlar para fora do lado do clinch. Nunca deixar Dioginis encurtar a distância confortavelmente.'
      }
    ],
    victory_scenarios: [
      { scenario: 'Luta fica no pé (Striking)',        rocha_win_probability: 0.82, confidence_interval: '0.72–0.90', key_condition: 'Matheus mantém distância, nega takedowns, domina com jab + volume' },
      { scenario: 'Dioginis leva pro chão em R1',      rocha_win_probability: 0.38, confidence_interval: '0.25–0.52', key_condition: 'Se Dioginis consegue takedown precoce, submissions são perigosas' },
      { scenario: 'Vai para decisão em 3 rounds',      rocha_win_probability: 0.85, confidence_interval: '0.76–0.92', key_condition: 'Dioginis perdeu últimas 2 decisões — cardio/volume não acompanham Matheus' },
      { scenario: 'Matheus finaliza por TKO/KO',       rocha_win_probability: 0.44, confidence_interval: '0.32–0.56', key_condition: 'Dioginis tem chin vulnerável — 3 TKOs sofridos. Matheus pode parar com volume' },
    ]
  };
}

function getDemoBio() {
  return {
    opponent_biomechanics: {
      fighter: 'Dioginis "Overeem" Souza',
      source_note: 'Análise baseada em 19 lutas profissionais. Padrão claro: submission specialist (8 de 12 wins por finalização), striking defense vulnerável.',
      identified_habits: [
        {
          habit: 'clinch_entry_predictable',
          description: 'Busca clinch/takedown como entrada principal para ground game. Fecha distância com head movement pobre — fica exposto durante a entrada.',
          frequency: '8 de 12 vitórias por submission. Padrão consistente: fechar → clínch → takedown → finalize.',
          confidence: 0.90,
          counter_opportunity: true,
          counter_suggestion: 'Antecipar o clinch. Lançar joelhada no corpo/plexo solar quando ele tentar fechar. Matheus tem striking superior — manter à distância.'
        },
        {
          habit: 'guard_submission_specialist',
          description: 'Submissions primárias: Triangle Choke (3x), Armbar (3x), Heel Hook, RNC. Guarda EXTREMAMENTE perigosa — finalizador oportunista de costas.',
          frequency: '8 finalizações em 12 vitórias. 63% submission rate.',
          confidence: 0.95,
          counter_opportunity: false,
          counter_suggestion: 'NUNCA entrar na guarda dele. Se derrubar, manter top control com GnP agressivo. Não engajar no jiu-jitsu — manter no striking.'
        },
        {
          habit: 'striking_defense_poor',
          description: 'Parado 3x por TKO/punches (Rasul Mirzaev R1, Estabili Amato R2, Luan Santiago decisão). Chin e head movement fracos — não aguenta volume de striking.',
          frequency: '3 derrotas por striking damage de 7 derrotas totais.',
          confidence: 0.88,
          counter_opportunity: true,
          counter_suggestion: 'Forçar trocação de striking. Volume constante — Dioginis não tem cardio nem defesa para acompanhar. Matheus domina no pé.'
        },
        {
          habit: 'decision_losses_pattern',
          description: '2 derrotas consecutivas por decisão (Luis Fernando SFT 40, Luan Santiago FMS). Não aguenta 3 rounds de volume — cardio/output caem drasticamente.',
          frequency: 'Últimas 2 lutas = derrotas por decisão unânime.',
          confidence: 0.92,
          counter_opportunity: true,
          counter_suggestion: 'Jogo longo. Evitar chão, manter no striking, acumular volume. No R3, Dioginis estará exausto — Matheus aumenta pressão.'
        },
        {
          habit: 'competition_level_regional',
          description: 'Adversários majoritariamente regionais (Brasil). Único fight internacional = derrota R1 TKO (Rasul Mirzaev, EFN 50). Luta pior contra oponentes de nível superior.',
          frequency: '1 de 1 luta internacional = derrota devastadora R1.',
          confidence: 0.85,
          counter_opportunity: true,
          counter_suggestion: 'Matheus tem experiência superior (LFA 151, SFT Fight of the Year). Impor ritmo de nível mais alto — Dioginis não acompanha.'
        }
      ]
    }
  };
}

function getDemoGameplan() {
  return {
    plan_a: {
      name: 'Controle de Distância + Nega Takedown',
      trigger: 'Luta começa — ativar de imediato',
      objective: 'Manter distância de striking. Negar TODOS os takedowns. Dioginis é perigoso no chão — não aceitar clinch. Dominar com jab + volume.',
      phases: {
        R1: 'Jab longo constante. Sprawl defense forte. Quando Dioginis tentar fechar, joelhada no corpo e SAIR. Circlar para fora. Não engajar no clinch.',
        R2: 'Aumentar volume de striking. Dioginis começa a cansar. Combinações de 2-3 golpes. Manter pressão à distância — nunca deixar ele descansar.',
        R3: 'VOLUME MÁXIMO. Dioginis perdeu últimas 2 decisões — cardio dele não aguenta. Pressão constante, forçar trocação. Matheus fecha dominando.'
      },
      exit_condition: 'Se Dioginis conseguir 2+ takedowns bem-sucedidos → Plano B'
    },
    plan_b: {
      name: 'Ground & Pound Agressivo',
      trigger: 'Se Dioginis conseguir takedown e luta vai pro chão',
      objective: 'Controlar top position com GnP violento. NUNCA entrar na guarda dele — submissions são perigosas. Stand-up imediato ou GnP até referee parar.',
      key_tactic: 'Se derrubar ou contra-derrubar: manter top control, punches no rosto, cotovelos se abrir. NÃO BUSCAR FINALIZAÇÕES — apenas dano. Levantar assim que possível.'
    },
    plan_c: {
      name: 'Emergency: Defesa de Submission',
      trigger: 'Se Dioginis conseguir posição dominante no chão (mount, costas, ou guarda ativa)',
      objective: 'Sobreviver à tentativa de finalização e voltar para o pé o mais rápido possível.',
      immediate_actions: [
        'Se triangle/armbar: posturar violentamente, levantar ele do chão, slam se necessário',
        'Se RNC: proteger pescoço com duas mãos, fight the hands, não deixar fechar',
        'Pedir stand-up ao referee — mostrar atividade constante'
      ]
    },
    round_breakdown: [
      {
        round: 1,
        objective: 'Estabelecer controle de distância',
        energy_level: 'HIGH',
        primary_tactic: 'Jab longo constante. Sprawl defense pronta. Quando Dioginis tentar fechar, joelhada no corpo + sair lateral. Não aceitar clinch. Manter no striking.',
        alert: 'Dioginis vai buscar takedown nos primeiros 2 minutos. Se conseguir levar pro chão, submissions são perigosas. PRIORIDADE: negar takedowns.'
      },
      {
        round: 2,
        objective: 'Aumentar pressão de volume',
        energy_level: 'HIGH',
        primary_tactic: 'Volume maior. Dioginis começa a cansar. Combinações de 2-3 golpes. Forçar trocação onde ele é fraco. Não deixar respirar — pressão constante.',
        alert: 'Dioginis pode tentar takedown desesperado por sentir desvantagem. Manter sprawl defense ativa. Não baixar guarda.'
      },
      {
        round: 3,
        objective: 'Fechar com dominância total',
        energy_level: 'MEDIUM',
        primary_tactic: 'VOLUME MÁXIMO. Dioginis perdeu últimas 2 decisões — cardio dele acabou. Pressão sustentada. Se abrir, ir para o finish.',
        alert: 'Matheus está confortável em R3 (SFT 56 Fight of the Year). Dioginis está exausto e perdido. Aumentar ritmo — fechar forte.'
      }
    ],
    specific_counters: [
      {
        opponent_habit: 'Clinch Entry para Takedown',
        cue: 'Dioginis abaixa nível, tenta fechar distância com head movement pobre',
        counter_action: 'Joelhada no corpo/plexo solar durante a entrada. Sair lateral imediatamente. Não deixar ele encostar.',
        frequency: 'Primeiros 2 minutos de cada round — padrão de entrada primário',
        priority: 'CRITICAL'
      },
      {
        opponent_habit: 'Guarda perigosa (Triangle/Armbar specialist)',
        cue: 'Se luta vai pro chão e Dioginis fica de costas',
        counter_action: 'NÃO entrar na guarda. Manter top control com postura alta, GnP agressivo. Levantar assim que possível — não engajar no jiu-jitsu.',
        frequency: '8 de 12 vitórias por submission — guarda EXTREMAMENTE perigosa',
        priority: 'CRITICAL'
      },
      {
        opponent_habit: 'Striking Defense Fraca',
        cue: 'Dioginis tenta trocar golpes mas não tem head movement — fica parado após atacar',
        counter_action: 'Volume de punches na cabeça. Combinações de 3-4 golpes. Dioginis não aguenta — 3 TKOs sofridos. Forçar trocação.',
        frequency: 'Toda vez que ele tentar trocar no striking',
        priority: 'HIGH'
      },
      {
        opponent_habit: 'Fade em rounds avançados (cardio)',
        cue: 'R2/R3: Dioginis começa a baixar mãos, respiração pesada, output cai',
        counter_action: 'Aumentar volume dramaticamente. Pressão constante — ele não aguenta. Matheus fecha forte.',
        frequency: 'R2/R3 completo — padrão de 2 derrotas consecutivas por decisão',
        priority: 'HIGH'
      }
    ]
  };
}
