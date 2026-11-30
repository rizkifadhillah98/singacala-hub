// ==========================================================================
// STANDINGS MODULE - Table, Ranks, Sorting, Form Indicators
// ==========================================================================

import { state } from './state.js';
import { buildFormMap, showToast, matchClubs } from './utils.js';
import { renderStatsOverview } from './stats.js';
import { populateClubsFilterMenu, openMatchDetail } from './fixtures.js';
import {
  renderProgressionChart,
  initProgressionTabs,
  computeGroupProgression,
  focusClubInProgression,
} from './progression-chart.js';
import { renderPsgcOddsPanel, calculatePsgcOdds } from './psgc-odds.js';
import { getLanguage, t, formatMatchDate } from './i18n.js';

export {
  initProgressionTabs,
  renderProgressionChart,
  renderPsgcOddsPanel,
  calculatePsgcOdds,
  focusClubInProgression,
};

/**
 * Compute real week-over-week rank delta for each club using progression history.
 * Returns { [clubName]: { delta: number, prevWeek: number | null } }
 */
function computeRealRankDeltas() {
  const deltas = {};
  const groupName = state.selectedGroup || 'Grup A';
  const prog = computeGroupProgression(groupName);
  if (!prog || prog.emptyRange || !prog.trajectory) return deltas;

  Object.entries(prog.trajectory).forEach(([clubName, points]) => {
    if (!Array.isArray(points) || points.length < 2) {
      deltas[clubName] = { delta: 0, prevWeek: null };
      return;
    }
    const latest = points[points.length - 1];
    const prev = points[points.length - 2];
    // Positive delta means moved UP (e.g., prev rank 5 -> latest rank 3 = +2)
    deltas[clubName] = {
      delta: prev.rank - latest.rank,
      prevWeek: prev.pekan,
    };
  });

  return deltas;
}

/**
 * Render the compact PSGC Matchday Spotlight Strip above the Standings table
 */
export function renderPsgcMatchdayStrip() {
  const strip = document.getElementById('psgc-matchday-strip');
  if (!strip) return;

  if (!state.standingsData || !state.standingsData.klasemen || !Array.isArray(state.fixturesData)) {
    return;
  }

  const isEn = getLanguage() === 'en';
  const psgcTeam = state.standingsData.klasemen.find(
    (team) => team.klub && team.klub.toLowerCase().includes('psgc')
  );
  if (!psgcTeam) {
    strip.style.display = 'none';
    return;
  }

  strip.style.display = '';

  // Find PSGC's next upcoming (non-FT) match
  const sortedWeeks = [...state.fixturesData].sort((a, b) => a.pekan - b.pekan);
  let nextMatch = null;
  for (const w of sortedWeeks) {
    const found = (w.pertandingan || []).find(
      (m) =>
        m.status !== 'FT' &&
        (matchClubs(m.timHome, psgcTeam.klub) || matchClubs(m.timAway, psgcTeam.klub))
    );
    if (found) {
      nextMatch = { ...found, pekan: w.pekan };
      break;
    }
  }

  const rankPtsLabel = t('psgc_strip_rank_pts', {
    rank: psgcTeam.posisi,
    pts: psgcTeam.poin,
  });

  if (!nextMatch) {
    strip.innerHTML = `
      <div class="psgc-strip-inner is-complete">
        <div class="psgc-strip-left">
          <div class="psgc-strip-meta-row">
            <span class="psgc-strip-pill done">${t('psgc_strip_season_done')}</span>
            <span class="psgc-strip-rank-chip">${rankPtsLabel}</span>
          </div>
          <p class="psgc-strip-complete-text">${t('psgc_strip_all_done_text')}</p>
        </div>
        <div class="psgc-strip-actions">
          <button type="button" class="psgc-strip-btn primary" id="btn-strip-psgc-odds">
            <span>${t('psgc_strip_btn_odds')}</span>
          </button>
        </div>
      </div>
    `;
  } else {
    const isPsgcHome = matchClubs(nextMatch.timHome, psgcTeam.klub);
    const venueTag = isPsgcHome ? t('psgc_strip_home') : t('psgc_strip_away');
    const venueClass = isPsgcHome ? 'home' : 'away';
    const weekLabel = isEn ? `MW ${nextMatch.pekan}` : `Pekan ${nextMatch.pekan}`;
    const formattedDate = nextMatch.tanggal ? formatMatchDate(nextMatch.tanggal) : '';
    const kickoffTime = nextMatch.jam || nextMatch.waktu || '';
    const scheduleMeta = [formattedDate, kickoffTime ? `${kickoffTime} WIB` : '', nextMatch.stadion]
      .filter(Boolean)
      .join(' • ');

    strip.innerHTML = `
      <div class="psgc-strip-inner">
        <div class="psgc-strip-left">
          <div class="psgc-strip-meta-row">
            <span class="psgc-strip-pill live-dot">${t('psgc_strip_next_badge')}</span>
            <span class="psgc-strip-week-chip">${weekLabel}</span>
            <span class="psgc-strip-venue-chip ${venueClass}">${venueTag}</span>
            <span class="psgc-strip-rank-chip">${rankPtsLabel}</span>
          </div>
          <div class="psgc-strip-matchup">
            <div class="psgc-strip-team ${isPsgcHome ? 'is-psgc' : ''}">
              <img src="${nextMatch.logoHome || ''}" alt="${nextMatch.timHome}" class="psgc-strip-logo" loading="lazy" onerror="this.style.opacity='0.2'">
              <span class="psgc-strip-team-name">${nextMatch.timHome}</span>
            </div>
            <span class="psgc-strip-vs">VS</span>
            <div class="psgc-strip-team ${!isPsgcHome ? 'is-psgc' : ''}">
              <img src="${nextMatch.logoAway || ''}" alt="${nextMatch.timAway}" class="psgc-strip-logo" loading="lazy" onerror="this.style.opacity='0.2'">
              <span class="psgc-strip-team-name">${nextMatch.timAway}</span>
            </div>
          </div>
          ${scheduleMeta ? `<div class="psgc-strip-schedule">${scheduleMeta}</div>` : ''}
        </div>
        <div class="psgc-strip-actions">
          <button type="button" class="psgc-strip-btn secondary" id="btn-strip-match-detail">
            <span>${t('psgc_strip_btn_detail')}</span>
          </button>
          <button type="button" class="psgc-strip-btn primary" id="btn-strip-psgc-odds">
            <span>${t('psgc_strip_btn_odds')}</span>
          </button>
        </div>
      </div>
    `;

    const detailBtn = document.getElementById('btn-strip-match-detail');
    if (detailBtn) {
      detailBtn.addEventListener('click', () => openMatchDetail(nextMatch));
    }
  }

  const oddsBtn = document.getElementById('btn-strip-psgc-odds');
  if (oddsBtn) {
    oddsBtn.addEventListener('click', () => {
      const btnPsgc = document.getElementById('btn-subview-psgc');
      if (btnPsgc) btnPsgc.click();
    });
  }
}

export function updateStandingsHeaders() {
  const isEn = getLanguage() === 'en';
  const table = document.getElementById('standings-table');
  if (!table) return;

  const activeCol = state.sortStandingsCol;
  const isAsc = state.sortStandingsAsc;

  const headers = [
    { sel: '[data-sort="posisi"]', label: 'Pos' },
    { sel: '.col-club', label: isEn ? 'Club' : 'Klub' },
    { sel: '[data-sort="poin"]', label: isEn ? 'Pts' : 'Poin' },
    { sel: '[data-sort="main"]', label: isEn ? 'P' : 'Main' },
    { sel: '[data-sort="menang"]', label: isEn ? 'W' : 'M' },
    { sel: '[data-sort="seri"]', label: isEn ? 'D' : 'S' },
    { sel: '[data-sort="kalah"]', label: isEn ? 'L' : 'K' },
    { sel: '[data-sort="gf"]', label: isEn ? 'GF' : 'GM' },
    { sel: '[data-sort="ga"]', label: isEn ? 'GA' : 'GK' },
    { sel: '[data-sort="gd"]', label: isEn ? 'GD' : 'SG' },
  ];

  headers.forEach(({ sel, label }) => {
    const th = table.querySelector(sel);
    if (!th) return;
    const colKey = th.getAttribute('data-sort');
    const isActive = colKey && colKey === activeCol;
    const arrow = isActive ? (isAsc ? '▲' : '▼') : '⇅';
    th.classList.toggle('sort-active', !!isActive);
    th.setAttribute('aria-sort', isActive ? (isAsc ? 'ascending' : 'descending') : 'none');
    th.innerHTML = `${label} <span class="sort-arrows ${isActive ? 'active' : ''}">${arrow}</span>`;
  });

  const thForm = table.querySelector('.col-form');
  if (thForm) thForm.textContent = isEn ? 'Last 5' : '5 Laga Terakhir';
}

export function updateStandingsLegends() {
  const isEn = getLanguage() === 'en';
  const legends = document.querySelectorAll('.standings-legend-footer');
  legends.forEach((legend) => {
    const items = legend.querySelectorAll('.legend-item span:not(.legend-color-indicator)');
    if (items.length >= 4) {
      if (legend.classList.contains('sim-legend')) {
        items[0].textContent = isEn ? 'Grand Final & Automatic Promotion (P1)' : 'Grand Final & Promosi Otomatis (P1)';
        items[1].textContent = isEn ? 'Promotion Play-off (P2)' : 'Play-off Promosi (P2)';
        items[2].textContent = isEn ? 'Relegation Play-off (P9)' : 'Play-off Degradasi (P9)';
        items[3].textContent = isEn ? 'Direct Relegation (P10)' : 'Degradasi Langsung (P10)';
      } else {
        items[0].textContent = isEn ? 'Grand Final & Automatic Promotion (Rank 1)' : 'Grand Final & Promosi Otomatis (Peringkat 1)';
        items[1].textContent = isEn ? 'Promotion Play-off (Rank 2)' : 'Play-off Promosi (Peringkat 2)';
        items[2].textContent = isEn ? 'Relegation Play-off (Rank 9)' : 'Play-off Degradasi (Peringkat 9)';
        items[3].textContent = isEn ? 'Direct Relegation (Rank 10)' : 'Degradasi Langsung (Peringkat 10)';
      }
    }
  });
}

export function renderStandingsTable() {
  const tbody = document.getElementById('standings-table-body');
  if (!tbody) return;

  const isEn = getLanguage() === 'en';
  updateStandingsHeaders();
  updateStandingsLegends();
  renderPsgcMatchdayStrip();

  if (!state.standingsData || !state.standingsData.klasemen) {
    tbody.innerHTML = `<tr><td colspan="11" class="loading-cell">${isEn ? 'Standings data unavailable.' : 'Data klasemen tidak tersedia.'}</td></tr>`;
    return;
  }

  const realDeltas = computeRealRankDeltas();
  let list = [...state.standingsData.klasemen];

  // Sorting
  const key = state.sortStandingsCol;
  const asc = state.sortStandingsAsc;
  list.sort((a, b) => {
    let valA = a[key];
    let valB = b[key];
    if (typeof valA === 'string') {
      return asc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return asc ? valA - valB : valB - valA;
  });

  tbody.innerHTML = list
    .map((team, index) => {
      const pos = team.posisi || index + 1;

      // Indicator bar on left edge & status tooltip sesuai Regulasi Liga 2 2026/27
      let rowClass = '';
      let rankTitle = '';
      if (pos === 1) {
        rowClass = 'rank-grandfinal'; // Solid green: Grand Final & Promosi Otomatis
        rankTitle = isEn
          ? 'Rank 1: Grand Final & Automatic Promotion to BRI Super League'
          : 'Peringkat 1: Babak Grand Final & Promosi Otomatis ke BRI Super League';
      } else if (pos === 2) {
        rowClass = 'rank-playoff-promosi'; // Dashed blue: Play-off Promosi
        rankTitle = isEn
          ? 'Rank 2: Promotion Play-off to BRI Super League'
          : 'Peringkat 2: Babak Play-off Promosi ke BRI Super League';
      } else if (pos === 9) {
        rowClass = 'rank-playoff-degradasi'; // Dashed red: Play-off Degradasi
        rankTitle = isEn
          ? 'Rank 9: Relegation Play-off to Liga Nusantara'
          : 'Peringkat 9: Babak Play-off Degradasi ke Liga Nusantara';
      } else if (pos === 10) {
        rowClass = 'rank-relegation'; // Solid red: Degradasi Langsung
        rankTitle = isEn
          ? 'Rank 10: Direct Relegation to Liga Nusantara'
          : 'Peringkat 10: Degradasi Langsung ke Liga Nusantara';
      } else {
        rankTitle = isEn
          ? `Rank ${pos}: Remains in Liga 2`
          : `Peringkat ${pos}: Bertahan di Liga 2`;
      }

      // Real week-over-week rank trend icon
      const deltaInfo = realDeltas[team.klub] || { delta: 0, prevWeek: null };
      let trendIcon = '';
      if (deltaInfo.delta > 0) {
        const tip = deltaInfo.prevWeek
          ? t('rank_trend_up_by', { delta: deltaInfo.delta, prevWeek: deltaInfo.prevWeek })
          : (isEn ? 'Rank up' : 'Naik peringkat');
        trendIcon = `<span class="rank-trend-icon up" title="${tip}">▲<span class="trend-delta-num">${deltaInfo.delta}</span></span>`;
      } else if (deltaInfo.delta < 0) {
        const absDelta = Math.abs(deltaInfo.delta);
        const tip = deltaInfo.prevWeek
          ? t('rank_trend_down_by', { delta: absDelta, prevWeek: deltaInfo.prevWeek })
          : (isEn ? 'Rank down' : 'Turun peringkat');
        trendIcon = `<span class="rank-trend-icon down" title="${tip}">▼<span class="trend-delta-num">${absDelta}</span></span>`;
      } else {
        const tip = deltaInfo.prevWeek
          ? t('rank_trend_same', { prevWeek: deltaInfo.prevWeek })
          : '';
        trendIcon = `<span class="rank-trend-icon neutral" ${tip ? `title="${tip}"` : ''}></span>`;
      }

      // Penalty badge
      const penaltyBadge =
        team.catatanPenalti < 0
          ? `<span class="penalty-tag" title="${isEn ? `Penalty deduction of ${Math.abs(team.catatanPenalti)} points` : `Sanksi pengurangan ${Math.abs(team.catatanPenalti)} poin`}">${team.catatanPenalti}</span>`
          : '';

      // Last 5 matches Form (clickable to open Match Detail)
      const history = state.teamsFormMap[team.klub] || [];
      const last5 = history.slice(-5);

      let formBadgesHtml = '';
      if (last5.length > 0) {
        const clickHint = t('form_badge_click_hint');
        formBadgesHtml = last5
          .map((m, mIdx) => {
            const isLatest = mIdx === last5.length - 1;
            const resClass = m.result.toLowerCase();
            const matchTip = isEn
              ? `Matchweek ${m.pekan}: vs ${m.opponent} (${m.score}) — ${clickHint}`
              : `Pekan ${m.pekan}: vs ${m.opponent} (${m.score}) — ${clickHint}`;
            return `
              <button type="button" class="form-circle form-circle-btn ${resClass} ${isLatest ? 'latest' : ''}"
                      data-form-club="${team.klub.replace(/"/g, '&quot;')}"
                      data-form-idx="${mIdx}"
                      title="${matchTip}"
                      aria-label="${matchTip}">
                ${m.result}
              </button>
            `;
          })
          .join('');
      } else {
        formBadgesHtml = `<span style="color: var(--text-dim); font-size: 12px;">-</span>`;
      }

      const gdSign = team.gd > 0 ? `+${team.gd}` : team.gd;
      const isPsgc = team.klub && team.klub.toLowerCase().includes('psgc');
      const rowHint = t('club_qv_row_hint');

      return `
        <tr class="standings-clickable-row ${rowClass} ${isPsgc ? 'psgc-row' : ''}" title="${rankTitle} — ${rowHint}" data-club="${team.klub.replace(/"/g, '&quot;')}" tabindex="0">
          <td class="col-pos">
            <div class="pos-cell-wrap" title="${rankTitle}">
              <span class="rank-number">${pos}</span>
              ${trendIcon}
            </div>
          </td>
          <td class="col-club">
            <div class="club-cell-wrap">
              <img src="${team.logo}" alt="${team.klub}" class="club-emblem" loading="lazy" onerror="this.style.opacity='0.2'">
              <span class="club-title">${team.klub}</span>
              ${penaltyBadge}
            </div>
          </td>
          <td class="col-stat pts-highlight">${team.poin}</td>
          <td class="col-stat">${team.main}</td>
          <td class="col-stat">${team.menang}</td>
          <td class="col-stat">${team.seri}</td>
          <td class="col-stat">${team.kalah}</td>
          <td class="col-stat">${team.gf}</td>
          <td class="col-stat">${team.ga}</td>
          <td class="col-stat">${gdSign}</td>
          <td class="col-form">
            <div class="form-badges-wrap">
              ${formBadgesHtml}
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  bindStandingsInteractions(tbody);
  syncRivalWatchTableHighlight();
  if (rivalWatchOpen) {
    renderRivalWatchPanel();
  }
}

let standingsInteractionsBound = false;

function bindStandingsInteractions(tbody) {
  if (standingsInteractionsBound || !tbody) return;
  standingsInteractionsBound = true;

  tbody.addEventListener('click', (e) => {
    // 1. Click on a Last 5 form badge -> open Match Detail directly
    const formBtn = e.target.closest('.form-circle-btn');
    if (formBtn) {
      e.stopPropagation();
      const club = formBtn.getAttribute('data-form-club');
      const idx = parseInt(formBtn.getAttribute('data-form-idx'), 10);
      const history = (state.teamsFormMap && state.teamsFormMap[club]) || [];
      const last5 = history.slice(-5);
      const entry = last5[idx];
      if (entry && entry.match) {
        openMatchDetail(entry.match);
      }
      return;
    }

    // 2. Click on a club row -> open Club Quick-View
    const row = e.target.closest('tr[data-club]');
    if (row) {
      const clubName = row.getAttribute('data-club');
      if (clubName) {
        window.dispatchEvent(new CustomEvent('singacala:open-club-quickview', { detail: { clubName } }));
      }
    }
  });

  tbody.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('.form-circle-btn')) return;
    const row = e.target.closest('tr[data-club]');
    if (row) {
      e.preventDefault();
      const clubName = row.getAttribute('data-club');
      if (clubName) {
        window.dispatchEvent(new CustomEvent('singacala:open-club-quickview', { detail: { clubName } }));
      }
    }
  });
}

// Standings Table Sorting Handler
export function setupTableSorting() {
  document.querySelectorAll('.standings-table th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const col = th.getAttribute('data-sort');
      if (state.sortStandingsCol === col) {
        state.sortStandingsAsc = !state.sortStandingsAsc;
      } else {
        state.sortStandingsCol = col;
        state.sortStandingsAsc = col === 'klub' ? true : false; // Default desc for stats
      }
      renderStandingsTable();
    });
  });

  setupRivalWatchToggle();
}

// Switch between Grup A and Grup B
export function switchGroup(groupName) {
  if (!state.standingsGroups || state.standingsGroups.length === 0) return;
  const target =
    state.standingsGroups.find((g) => g.grup.toLowerCase() === groupName.toLowerCase()) ||
    state.standingsGroups[0];
  if (!target) return;

  state.selectedGroup = target.grup;
  state.standingsData = target;

  // Sync Mini category pills
  document.querySelectorAll('.mini-pill[data-category]').forEach((pill) => {
    if (pill.getAttribute('data-category').toLowerCase() === target.grup.toLowerCase()) {
      pill.classList.add('active');
    } else {
      pill.classList.remove('active');
    }
  });

  // Sync Standings Group Select dropdown
  const groupSelect = document.getElementById('filter-group-select');
  if (groupSelect && groupSelect.value !== target.grup) {
    groupSelect.value = target.grup;
  }

  // Sync Drawer group buttons
  document.querySelectorAll('.drawer-group-btn').forEach((btn) => {
    if (btn.getAttribute('data-group').toLowerCase() === target.grup.toLowerCase()) {
      btn.classList.add('active');
      btn.style.background = '#e11d48';
      btn.style.color = '#ffffff';
    } else {
      btn.classList.remove('active');
      btn.style.background = 'transparent';
      btn.style.color = 'var(--text-white)';
    }
  });

  // Re-build form map and update views
  state.teamsFormMap = buildFormMap(state.standingsData.klasemen, state.fixturesData);
  renderStandingsTable();
  renderProgressionChart();
  renderPsgcOddsPanel();
  renderStatsOverview();
  populateClubsFilterMenu();

  showToast('Kategori Grup', `Menampilkan ${target.grup} (${target.totalTim} Klub)`, '🏆', 2500);
}

// ==========================================================================
// RIVAL WATCH MODE (2–3 CLUBS SIDE-BY-SIDE ZONE COMPARISON)
// ==========================================================================

let rivalWatchOpen = false;
let rivalWatchClubs = [];
let rivalWatchBound = false;

function getDefaultRivalWatchClubs(klasemen) {
  if (!Array.isArray(klasemen) || klasemen.length === 0) return [];
  const sorted = [...klasemen].sort((a, b) => (a.posisi || 99) - (b.posisi || 99));
  const psgcIdx = sorted.findIndex((c) => c.klub && c.klub.toLowerCase().includes('psgc'));
  if (psgcIdx === -1) {
    return sorted.slice(0, 3).map((c) => c.klub);
  }
  // Pick 2 clubs directly ABOVE PSGC + PSGC itself (falls back cleanly if PSGC is P1 or P2)
  const start = Math.max(0, psgcIdx - 2);
  return sorted.slice(start, start + 3).map((c) => c.klub);
}

function syncRivalWatchTableHighlight() {
  const tbody = document.getElementById('standings-table-body');
  if (!tbody) return;
  const activeSet = rivalWatchOpen ? new Set(rivalWatchClubs) : new Set();
  tbody.querySelectorAll('tr[data-club]').forEach((row) => {
    const club = row.getAttribute('data-club');
    row.classList.toggle('rival-watched-row', activeSet.has(club));
  });
}

function getClubRemainingScheduleProfile(clubName, rankByClub) {
  const upcoming = [];
  let homeCount = 0;
  let awayCount = 0;
  let oppRankSum = 0;
  let oppRankCount = 0;

  if (Array.isArray(state.fixturesData)) {
    const sortedWeeks = [...state.fixturesData].sort((a, b) => a.pekan - b.pekan);
    sortedWeeks.forEach((w) => {
      (w.pertandingan || []).forEach((m) => {
        if (m.grup !== 'Grup A' || m.status === 'FT') return;
        const isHome = matchClubs(m.timHome, clubName);
        const isAway = matchClubs(m.timAway, clubName);
        if (!isHome && !isAway) return;

        const oppName = isHome ? m.timAway : m.timHome;
        const matchedOppKey = Object.keys(rankByClub).find((k) => matchClubs(k, oppName));
        const oppRank = matchedOppKey ? rankByClub[matchedOppKey] : 5;

        if (isHome) homeCount++;
        else awayCount++;
        oppRankSum += oppRank;
        oppRankCount++;

        upcoming.push({
          match: { ...m, weekNum: w.pekan, pekan: w.pekan },
          pekan: w.pekan,
          isHome,
          oppName,
          oppRank,
        });
      });
    });
  }

  const avgOppRank = oppRankCount > 0 ? oppRankSum / oppRankCount : 5.5;
  let diffTier = 'balanced';
  if (avgOppRank <= 4.5) diffTier = 'tough';
  else if (avgOppRank > 6.3) diffTier = 'favorable';

  return {
    total: upcoming.length,
    homeCount,
    awayCount,
    avgOppRank,
    diffTier,
    next3: upcoming.slice(0, 3),
  };
}

export function renderRivalWatchPanel() {
  const panel = document.getElementById('rival-watch-panel');
  const toggleBtn = document.getElementById('btn-toggle-rival-watch');
  const toggleLabel = document.getElementById('btn-toggle-rival-watch-label');
  if (!panel) return;

  const lang = getLanguage();
  const isEn = lang === 'en';
  if (toggleLabel) toggleLabel.textContent = t('rw_btn_toggle', {}, lang);

  if (!rivalWatchOpen || !state.standingsData || !state.standingsData.klasemen) {
    panel.hidden = true;
    if (toggleBtn) {
      toggleBtn.classList.remove('active');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }
    syncRivalWatchTableHighlight();
    return;
  }

  const klasemen = [...state.standingsData.klasemen].sort(
    (a, b) => (a.posisi || 99) - (b.posisi || 99)
  );
  if (rivalWatchClubs.length < 2) {
    rivalWatchClubs = getDefaultRivalWatchClubs(klasemen);
  }

  panel.hidden = false;
  if (toggleBtn) {
    toggleBtn.classList.add('active');
    toggleBtn.setAttribute('aria-expanded', 'true');
  }

  const rankByClub = {};
  klasemen.forEach((c) => {
    rankByClub[c.klub] = Number(c.posisi) || 5;
  });

  // Sort selected clubs by standings rank
  const selectedTeams = rivalWatchClubs
    .map((name) => klasemen.find((c) => c.klub === name))
    .filter(Boolean)
    .sort((a, b) => (a.posisi || 99) - (b.posisi || 99));

  const leaderPts = selectedTeams.length > 0 ? Math.max(...selectedTeams.map((c) => c.poin)) : 0;

  const chipsHtml = klasemen
    .map((c) => {
      const isSelected = rivalWatchClubs.includes(c.klub);
      const isPsgc = c.klub && c.klub.toLowerCase().includes('psgc');
      const shortName = c.klub.split(/\s+/).slice(0, 2).join(' ');
      return `
        <button type="button" class="rw-club-chip ${isSelected ? 'active' : ''} ${isPsgc ? 'is-psgc' : ''}" data-rw-club="${c.klub.replace(/"/g, '&quot;')}">
          <span class="rw-chip-pos">#${c.posisi}</span>
          <span>${shortName}</span>
        </button>
      `;
    })
    .join('');

  const allNextMatchesRef = [];

  const cardsHtml = selectedTeams
    .map((team) => {
      const gap = team.poin - leaderPts;
      const isLeader = gap === 0;
      const isPsgc = team.klub && team.klub.toLowerCase().includes('psgc');
      const profile = getClubRemainingScheduleProfile(team.klub, rankByClub);

      const diffLabel =
        profile.diffTier === 'tough'
          ? t('rw_diff_tough', {}, lang)
          : profile.diffTier === 'favorable'
            ? t('rw_diff_favorable', {}, lang)
            : t('rw_diff_balanced', {}, lang);

      const next3Html =
        profile.next3.length > 0
          ? profile.next3
              .map((item) => {
                const refIdx = allNextMatchesRef.length;
                allNextMatchesRef.push(item.match);
                const venueLabel = item.isHome
                  ? t('psgc_strip_home', {}, lang)
                  : t('psgc_strip_away', {}, lang);
                const wk = isEn ? `MW ${item.pekan}` : `P${item.pekan}`;
                return `
                  <button type="button" class="rw-fixture-row" data-rw-match-idx="${refIdx}">
                    <span class="rw-fix-wk">${wk}</span>
                    <span class="rw-fix-venue ${item.isHome ? 'home' : 'away'}">${venueLabel}</span>
                    <span class="rw-fix-opp">${item.oppName}</span>
                    <span class="rw-fix-rank">#${item.oppRank}</span>
                  </button>
                `;
              })
              .join('')
          : `<div class="rw-empty-fix">${t('rw_no_upcoming', {}, lang)}</div>`;

      const gdSign = team.gd > 0 ? `+${team.gd}` : `${team.gd}`;

      return `
        <div class="rw-card ${isPsgc ? 'is-psgc' : ''}">
          <div class="rw-card-head">
            <div class="rw-card-club">
              <img src="${team.logo}" alt="${team.klub}" class="rw-card-logo" loading="lazy" onerror="this.style.opacity='0.2'">
              <div class="rw-card-titles">
                <strong class="rw-card-name">${team.klub}</strong>
                <span class="rw-card-meta">#${team.posisi} • ${team.poin} ${isEn ? 'Pts' : 'Poin'} • ${isEn ? 'GD' : 'SG'} ${gdSign}</span>
              </div>
            </div>
            <span class="rw-gap-pill ${isLeader ? 'leader' : 'behind'}">
              ${isLeader ? t('rw_leader_tag', {}, lang) : t('rw_gap_behind', { gap }, lang)}
            </span>
          </div>

          <div class="rw-card-metrics">
            <div class="rw-metric-box">
              <span class="rw-metric-lbl">${t('rw_remaining_label', {}, lang)}</span>
              <strong class="rw-metric-val">${t('rw_remaining_split', { total: profile.total, home: profile.homeCount, away: profile.awayCount }, lang)}</strong>
            </div>
            <div class="rw-metric-box">
              <span class="rw-metric-lbl">${t('rw_diff_label', {}, lang)}</span>
              <div class="rw-diff-row">
                <span class="rw-diff-badge ${profile.diffTier}">${diffLabel}</span>
                <span class="rw-diff-avg">${t('rw_diff_avg', { avg: profile.avgOppRank.toFixed(1) }, lang)}</span>
              </div>
            </div>
          </div>

          <div class="rw-next-block">
            <span class="rw-next-title">${t('rw_next_3_label', {}, lang)}</span>
            <div class="rw-next-list">${next3Html}</div>
          </div>
        </div>
      `;
    })
    .join('');

  panel.innerHTML = `
    <div class="rw-panel-inner">
      <div class="rw-panel-header">
        <div class="rw-panel-title-wrap">
          <h3 class="rw-panel-title">${t('rw_title', {}, lang)}</h3>
          <p class="rw-panel-subtitle">${t('rw_subtitle', {}, lang)}</p>
        </div>
        <div class="rw-panel-head-actions">
          <button type="button" class="rw-preset-btn" data-rw-preset="releg">${t('rw_preset_releg', {}, lang)}</button>
          <button type="button" class="rw-preset-btn" data-rw-preset="promo">${t('rw_preset_promo', {}, lang)}</button>
          <button type="button" class="rw-close-btn" id="btn-close-rival-watch" aria-label="${t('rw_close_aria', {}, lang)}">✕</button>
        </div>
      </div>

      <div class="rw-chips-bar" role="group" aria-label="${t('rw_title', {}, lang)}">
        ${chipsHtml}
      </div>

      <div class="rw-cards-grid cols-${selectedTeams.length}">
        ${cardsHtml}
      </div>
    </div>
  `;

  // Bind preset buttons
  panel.querySelectorAll('[data-rw-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.getAttribute('data-rw-preset');
      if (preset === 'promo') {
        rivalWatchClubs = klasemen.slice(0, 3).map((c) => c.klub);
      } else {
        rivalWatchClubs = klasemen.slice(-3).map((c) => c.klub);
      }
      renderRivalWatchPanel();
    });
  });

  // Bind close button
  const closeBtn = panel.querySelector('#btn-close-rival-watch');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      rivalWatchOpen = false;
      renderRivalWatchPanel();
    });
  }

  // Bind club chip toggle (2–3 clubs)
  panel.querySelectorAll('[data-rw-club]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const club = chip.getAttribute('data-rw-club');
      if (!club) return;
      const idx = rivalWatchClubs.indexOf(club);
      if (idx >= 0) {
        if (rivalWatchClubs.length <= 2) return; // keep at least 2 clubs
        rivalWatchClubs.splice(idx, 1);
      } else {
        if (rivalWatchClubs.length >= 3) {
          rivalWatchClubs.shift();
        }
        rivalWatchClubs.push(club);
      }
      renderRivalWatchPanel();
    });
  });

  // Bind clickable upcoming fixture rows -> open Match Detail
  panel.querySelectorAll('[data-rw-match-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-rw-match-idx'), 10);
      const match = allNextMatchesRef[idx];
      if (match) openMatchDetail(match);
    });
  });

  syncRivalWatchTableHighlight();
}

function setupRivalWatchToggle() {
  if (rivalWatchBound) return;
  rivalWatchBound = true;

  const toggleBtn = document.getElementById('btn-toggle-rival-watch');
  if (!toggleBtn) return;

  toggleBtn.addEventListener('click', () => {
    // Ensure Table subview is active when opening Rival Watch
    const btnTable = document.getElementById('btn-subview-table');
    if (!rivalWatchOpen && btnTable && !btnTable.classList.contains('active')) {
      btnTable.click();
    }
    rivalWatchOpen = !rivalWatchOpen;
    renderRivalWatchPanel();
  });
}

