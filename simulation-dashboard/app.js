'use strict';

/* ============================================================
   SIMULATION DATA — The Simulator v1.1
   100 iterations · Matheus "Sniper" Rocha × Lucas "Boyka" de Araujo
============================================================ */
const SIM = {
  fighter: {
    name: 'Matheus “Sniper” Rocha',
    record: '9-1-0',
    win_rate: 68,
    tags: ['#1 SFT Lightweight', '24 anos', '1.80m \xb7 Env. 1.85m']
  },
  opponent: {
    name: 'Lucas “Boyka” de Araujo',
    record: '6-3-0',
    win_rate: 32,
    tags: ['100% Finish Rate', '30 anos', 'Pedro Rizzo School']
  },
  meta: {
    n: 100,
    ci_low: 59,
    ci_high: 77,
    fighter_wins: 68,
    opponent_wins: 32,
    decision_win_rate_fighter: 91.4,
    fights_before_r3: 51
  },
  stats: [
    { value: '68',      color: 'var(--blue)',  label: 'vitórias de 100 simulações',         sub: 'Matheus Rocha' },
    { value: '59–77%', color: 'var(--text-1)', label: 'intervalo de confiança 95%',    sub: 'calculado via Wilson interval' },
    { value: '91.4%',   color: 'var(--green)', label: 'win rate de Matheus em decisão',      sub: '32 de 35 decisões vencidas' },
    { value: '51%',     color: 'var(--text-1)', label: 'lutas terminam antes do R3',         sub: 'alta taxa de finalização de ambos' }
  ],
  methods_fighter: [
    { name: 'KO (Jab limpo)',       value: 12 },
    { name: 'TKO (Combina\xe7\xf5es)', value: 18 },
    { name: 'Decis\xe3o Un\xe2nime', value: 30 },
    { name: 'Decis\xe3o Dividida',  value:  8 }
  ],
  methods_opponent: [
    { name: 'TKO (Leg Kick)',   value: 18 },
    { name: 'TKO (Socos)',      value:  8 },
    { name: 'Decis\xe3o',       value:  6 }
  ],
  rounds: [
    { label: 'R1',      total: 23, a:  7, b: 16 },
    { label: 'R2',      total: 28, a: 16, b: 12 },
    { label: 'R3',      total: 14, a: 13, b:  1 },
    { label: 'Decis\xe3o', total: 35, a: 32, b:  3 }
  ],
  plans: [
    { name: 'Plano A', label: 'Jab Control & Distance',    acts: 62, rate: 72.6, status: 'strong',    bar: 'green'  },
    { name: 'Plano B', label: 'Leg Kick Damage Control',   acts: 28, rate: 50.0, status: 'uncertain', bar: 'orange' },
    { name: 'Plano C', label: 'R3 Territory',              acts: 10, rate: 90.0, status: 'strong',    bar: 'green'  }
  ],
  correlations: [
    { var: 'Luta chega ao R3',              val: 0.87, dir: 'blue', n: 49, note: 'Em 43 de 49 simula\xe7\xf5es com R3, Matheus venceu. R3 \xe9 territ\xf3rio quase exclusivo.' },
    { var: '2+ Leg Kicks Unchecked em R1',  val: 0.73, dir: 'red',  n: 44, note: 'Quando Boyka conecta 2+ kicks n\xe3o-checados, vence em 72.7% dos casos.' },
    { var: 'Check de Leg Kick R1 >50%',     val: 0.71, dir: 'blue', n: 58, note: 'Checks eficazes correlacionam a 0.71 com vit\xf3ria — e machucam o shin de Boyka.' },
    { var: 'Controle de Jab em R1',         val: 0.68, dir: 'blue', n: 54, note: 'Dominar o jab range em R1 correlaciona a 0.68 — vari\xe1vel mais control\xe1vel.' }
  ],
  insights: [
    {
      n: 1, type: 'confirma', label: 'CONFIRMA',
      title: 'R3 \xe9 quase garantia',
      stat: '87.8%', stat_label: 'win rate em R3', stat_color: 'var(--blue)',
      body: 'Em 43 de 49 simula\xe7\xf5es onde a luta chegou ao R3, Matheus venceu. R3 \xe9 territ\xf3rio completamente favor\xe1vel — Boyka tem zero vit\xf3rias documentadas em 3 rounds.',
      action: 'Se chegou ao R3: press\xe3o imediata, volume, n\xe3o coaste. Boyka est\xe1 fora do mapa.'
    },
    {
      n: 2, type: 'alerta', label: 'ALERTA CR\xcdTICO',
      title: '2+ Leg Kicks = Perigo Cr\xedtico',
      stat: '72.7%', stat_label: 'win rate Boyka com kicks unchecked', stat_color: 'var(--red)',
      body: 'Quando Boyka conecta 2+ leg kicks n\xe3o-checados em R1, ele vence em 72.7% dos casos. O check de leg kick \xe9 a vari\xe1vel de risco mais impactante desta luta.',
      action: 'CAMP: sequ\xeancia check → counter-jab como reflexo autom\xe1tico. 30 min/treino, todo treino.'
    },
    {
      n: 3, type: 'confirma', label: 'CONFIRMA',
      title: 'Jab \xe9 Barreira de Acesso',
      stat: '68.5%', stat_label: 'win rate com jab dominante em R1', stat_color: 'var(--blue)',
      body: 'Dominar o jab range em R1 correlaciona fortemente com vit\xf3ria. O jab imp\xeade Boyka de estabelecer a dist\xe2ncia ideal de leg kick.',
      action: 'Jab first, jab always. Cada jab que interrompe o passo de Boyka vale mais do que pontua\xe7\xe3o.'
    },
    {
      n: 4, type: 'questiona', label: 'QUESTIONA',
      title: 'Plano B \xe9 o Elo Fraco',
      stat: '50.0%', stat_label: 'win rate do Plano B', stat_color: 'var(--orange)',
      body: 'Quando Boyka estabelece dano de leg kick, o Plano B gera win rate de 50% — zona de incerteza. O gameplan precisa de maior robustez neste cen\xe1rio.',
      action: 'A melhor vers\xe3o do Plano B \xe9 nunca precisar dele. Treino de check reduz ativa\xe7\xe3o do Plano B.'
    },
    {
      n: 5, type: 'insight', label: 'INSIGHT',
      title: 'Luta Curta ou Vit\xf3ria Segura',
      stat: '91.4%', stat_label: 'win rate de Matheus em decis\xe3o', stat_color: 'var(--green)',
      body: '51% das simula\xe7\xf5es terminam antes do R3. Quando vai a decis\xe3o, Matheus vence 91.4% das vezes. Distribui\xe7\xe3o bimodal: ou Boyka finaliza cedo, ou Matheus vence nos pontos.',
      action: 'R1-R2: sobreviver com integridade. Cada round sobrevivido = +5-8pp na probabilidade de vit\xf3ria.'
    }
  ]
};

/* ============================================================
   BOOTSTRAP
============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  renderHero();
  renderStats();
  renderMethods();
  renderRounds();
  renderPlans();
  renderCorrelations();
  renderInsights();
  setupReveal();
  // Animate prob bar after a slight delay
  setTimeout(animateProbBar, 500);
});

/* ============================================================
   HERO
============================================================ */
function renderHero() {
  setText('name-a',   SIM.fighter.name);
  setText('record-a', SIM.fighter.record);
  setText('name-b',   SIM.opponent.name);
  setText('record-b', SIM.opponent.record);
  setText('pct-a',    SIM.fighter.win_rate + '%');
  setText('pct-b',    SIM.opponent.win_rate + '%');
  setText('ci',       'IC 95%: ' + SIM.meta.ci_low + '% — ' + SIM.meta.ci_high + '%');
  setText('hero-note', SIM.meta.n + ' itera\xe7\xf5es simuladas com vari\xe1veis aleat\xf3rias dentro dos intervalos de confian\xe7a dos dados');

  renderTags('tags-a', SIM.fighter.tags);
  renderTags('tags-b', SIM.opponent.tags);
}

function renderTags(id, tags) {
  const el = document.getElementById(id);
  tags.forEach(t => {
    const span = document.createElement('span');
    span.className = 'tag';
    span.textContent = t;
    el.appendChild(span);
  });
}

function animateProbBar() {
  const barA = document.getElementById('bar-a');
  const barB = document.getElementById('bar-b');
  if (barA) barA.style.width = SIM.fighter.win_rate + '%';
  if (barB) barB.style.width = SIM.opponent.win_rate + '%';
}

/* ============================================================
   STATS
============================================================ */
function renderStats() {
  const grid = document.getElementById('stats-grid');
  SIM.stats.forEach((s, i) => {
    const el = card('stat-card reveal');
    el.style.setProperty('--i', i);
    el.innerHTML = `
      <div class="stat-value" style="color:${s.color}">${s.value}</div>
      <div class="stat-label">${s.label}</div>
      <div class="stat-sub">${s.sub}</div>
    `;
    grid.appendChild(el);
  });
}

/* ============================================================
   METHODS
============================================================ */
function renderMethods() {
  const maxVal = 35;
  buildMethodRows(document.getElementById('methods-a'), SIM.methods_fighter, maxVal, 'bar-blue');
  buildMethodRows(document.getElementById('methods-b'), SIM.methods_opponent, maxVal, 'bar-red');
}

function buildMethodRows(container, items, maxVal, colorClass) {
  items.forEach(item => {
    const pct      = item.value;
    const barWidth = (item.value / maxVal) * 100;
    const row      = document.createElement('div');
    row.className  = 'method-row reveal';
    row.innerHTML  = `
      <span class="method-name">${item.name}</span>
      <div class="bar-track">
        <div class="bar-fill ${colorClass}" data-w="${barWidth.toFixed(1)}%"></div>
      </div>
      <span class="method-count">${item.value}</span>
      <span class="method-pct">${pct}%</span>
    `;
    container.appendChild(row);
  });
}

/* ============================================================
   ROUNDS
============================================================ */
function renderRounds() {
  const grid = document.getElementById('rounds-grid');
  SIM.rounds.forEach((r, i) => {
    const pctA = Math.round((r.a / r.total) * 100);
    const el   = card('round-card reveal');
    el.style.setProperty('--i', i);
    el.innerHTML = `
      <div class="round-tag">${r.label}</div>
      <div class="round-num">${r.total}</div>
      <div class="round-sub">simula\xe7\xf5es</div>
      <div class="round-seg">
        <div class="seg-a" data-w="${pctA}%"></div>
        <div class="seg-b"></div>
      </div>
      <div class="round-rows">
        <div class="round-row">
          <span class="round-who">Matheus</span>
          <span class="round-val val-blue">${r.a}</span>
        </div>
        <div class="round-row">
          <span class="round-who">Boyka</span>
          <span class="round-val val-red">${r.b}</span>
        </div>
      </div>
    `;
    grid.appendChild(el);
  });
}

/* ============================================================
   PLANS
============================================================ */
function renderPlans() {
  const grid = document.getElementById('plans-grid');
  SIM.plans.forEach((p, i) => {
    const badgeClass = p.status === 'strong' ? 'badge-strong' : 'badge-uncertain';
    const badgeLabel = p.status === 'strong' ? 'SINAL FORTE' : 'INCERTO';
    const barClass   = p.bar === 'green' ? 'plan-bar-green' : 'plan-bar-orange';
    const pctColor   = p.bar === 'green' ? 'var(--green)' : 'var(--orange)';

    const el = card('plan-card reveal');
    el.style.setProperty('--i', i);
    el.innerHTML = `
      <div class="plan-top">
        <span class="plan-name">${p.name}</span>
        <span class="plan-badge ${badgeClass}">${badgeLabel}</span>
      </div>
      <div class="plan-label">${p.label}</div>
      <div class="plan-pct" style="color:${pctColor}">${p.rate}%</div>
      <div class="plan-pct-label">win rate</div>
      <div class="plan-bar-track">
        <div class="plan-bar-fill ${barClass}" data-w="${p.rate}%"></div>
      </div>
      <div class="plan-acts">${p.acts} ativa\xe7\xf5es nas simula\xe7\xf5es</div>
    `;
    grid.appendChild(el);
  });
}

/* ============================================================
   CORRELATIONS
============================================================ */
function renderCorrelations() {
  const list = document.getElementById('corr-list');
  SIM.correlations.forEach(c => {
    const dotClass = c.dir === 'blue' ? 'dot-blue' : 'dot-red';
    const valColor = c.dir === 'blue' ? 'var(--blue)' : 'var(--red)';
    const row = card('corr-row reveal');
    row.innerHTML = `
      <div class="corr-dot ${dotClass}"></div>
      <div class="corr-var">${c.var}</div>
      <div class="corr-val" style="color:${valColor}">${c.val}</div>
      <span class="corr-sig">FORTE</span>
      <div class="corr-note">${c.note}</div>
    `;
    list.appendChild(row);
  });
}

/* ============================================================
   INSIGHTS
============================================================ */
function renderInsights() {
  const list = document.getElementById('insights-list');
  SIM.insights.forEach(ins => {
    const typeClass = 'type-' + ins.type;
    const el = card('reveal');
    el.innerHTML = `
      <div class="insight-top">
        <div class="insight-n">${ins.n}</div>
        <span class="insight-type ${typeClass}">${ins.label}</span>
        <h3 class="insight-title">${ins.title}</h3>
      </div>
      <div class="insight-body">
        <div class="insight-stat">
          <div class="insight-stat-val" style="color:${ins.stat_color}">${ins.stat}</div>
          <div class="insight-stat-lbl">${ins.stat_label}</div>
        </div>
        <div>
          <p class="insight-text">${ins.body}</p>
          <div class="insight-action">
            <span class="action-label">A\xe7\xe3o</span>
            ${ins.action}
          </div>
        </div>
      </div>
    `;
    list.appendChild(el);
  });
}

/* ============================================================
   SCROLL REVEAL + BAR ANIMATION
============================================================ */
function setupReveal() {
  const io = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;

        // Stagger within parent grid
        const siblings = Array.from(el.parentElement.children);
        const idx = siblings.indexOf(el);
        el.style.transitionDelay = (idx * 70) + 'ms';

        el.classList.add('visible');

        // Animate bars inside this card
        requestAnimationFrame(() => {
          el.querySelectorAll('[data-w]').forEach(bar => {
            bar.style.width = bar.dataset.w;
          });
        });

        io.unobserve(el);
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
  );

  document.querySelectorAll('.reveal, .reveal-up').forEach(el => io.observe(el));
}

/* ============================================================
   HELPERS
============================================================ */
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function card(...extraClasses) {
  const el = document.createElement('div');
  el.className = ['card', ...extraClasses].join(' ');
  return el;
}
