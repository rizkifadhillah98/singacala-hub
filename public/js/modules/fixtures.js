// ==========================================================================
// FIXTURES MODULE - Matchweeks, Fixtures Stream, Filter Dropdowns
// ==========================================================================

import { state } from './state.js';
import { matchClubs, showToast } from './utils.js';
import { getLanguage, t, formatMatchDate } from './i18n.js';

// ==========================================================================
// CALENDAR (.ics & Google Calendar) + LIVE KICK-OFF COUNTDOWN HELPERS
// ==========================================================================

const MONTH_NAME_MAP = {
  januari: 1, jan: 1, january: 1,
  februari: 2, feb: 2, february: 2,
  maret: 3, mar: 3, march: 3,
  april: 4, apr: 4,
  mei: 5, may: 5,
  juni: 6, jun: 6, june: 6,
  juli: 7, jul: 7, july: 7,
  agustus: 8, agu: 8, aug: 8, august: 8,
  september: 9, sep: 9, sept: 9,
  oktober: 10, okt: 10, oct: 10, october: 10,
  november: 11, nov: 11,
  desember: 12, des: 12, dec: 12, december: 12,
};

/**
 * Parse Indonesian/English date string (e.g. "Minggu, 6 Desember 2026") + WIB time ("19:00")
 * into exact Date objects anchored to Asia/Jakarta (+07:00).
 */
export function parseMatchKickoffDate(tanggal, waktu) {
  if (!tanggal || typeof tanggal !== 'string') return null;
  const cleaned = tanggal.replace(/,/g, ' ').trim();
  const match = cleaned.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (!match) return null;

  const day = parseInt(match[1], 10);
  const monthKey = match[2].toLowerCase();
  const month = MONTH_NAME_MAP[monthKey];
  const year = parseInt(match[3], 10);
  if (!month || !day || !year) return null;

  let hours = 15;
  let mins = 30;
  let hasExactTime = false;
  if (waktu && typeof waktu === 'string') {
    const tm = waktu.match(/(\d{1,2})[:.](\d{2})/);
    if (tm) {
      hours = parseInt(tm[1], 10);
      mins = parseInt(tm[2], 10);
      hasExactTime = true;
    }
  }

  const pad = (n) => String(n).padStart(2, '0');
  const isoWib = `${year}-${pad(month)}-${pad(day)}T${pad(hours)}:${pad(mins)}:00+07:00`;
  const startDate = new Date(isoWib);
  if (isNaN(startDate.getTime())) return null;

  const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000); // 2h match window
  return { startDate, endDate, hasExactTime };
}

function toIcsUtcString(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

function escapeIcsText(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

export function buildGoogleCalendarUrl(match) {
  const parsed = parseMatchKickoffDate(match.tanggal, match.waktu);
  if (!parsed) return null;
  const lang = getLanguage();
  const isEn = lang === 'en';
  const wk = match.weekNum || match.pekan;
  const wkSuffix = wk ? (isEn ? ` (Matchweek ${wk})` : ` (Pekan ${wk})`) : '';
  const summary = `${match.timHome} vs ${match.timAway}${wkSuffix}`;
  const location = match.stadion || (isEn ? 'Main Stadium' : 'Stadion Utama');
  const details = isEn
    ? `Pegadaian Championship 2026/27 — Group A. Kick-off ${match.waktu || '15:30'} WIB. Added via Singacala Hub.`
    : `Pegadaian Championship 2026/27 — Grup A. Sepak mula ${match.waktu || '15:30'} WIB. Ditambahkan dari Singacala Hub.`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: summary,
    dates: `${toIcsUtcString(parsed.startDate)}/${toIcsUtcString(parsed.endDate)}`,
    location,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadMatchIcs(match) {
  const parsed = parseMatchKickoffDate(match.tanggal, match.waktu);
  if (!parsed) return false;

  const lang = getLanguage();
  const isEn = lang === 'en';
  const wk = match.weekNum || match.pekan;
  const wkSuffix = wk ? (isEn ? ` (Matchweek ${wk})` : ` (Pekan ${wk})`) : '';
  const summary = `${match.timHome} vs ${match.timAway}${wkSuffix}`;
  const location = match.stadion || (isEn ? 'Main Stadium' : 'Stadion Utama');
  const description = isEn
    ? `Pegadaian Championship 2026/27 — Group A. Kick-off ${match.waktu || '15:30'} WIB. Singacala Hub.`
    : `Pegadaian Championship 2026/27 — Grup A. Sepak mula ${match.waktu || '15:30'} WIB. Singacala Hub.`;
  const alarmDesc = t('cal_alarm_desc', {}, lang);
  const uid = `singacala-mw${wk || 0}-${Date.now()}@singacalahub`;

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Singacala Hub//Pegadaian Championship 2026-27//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsUtcString(new Date())}`,
    `DTSTART:${toIcsUtcString(parsed.startDate)}`,
    `DTEND:${toIcsUtcString(parsed.endDate)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(alarmDesc)}`,
    'TRIGGER:-PT30M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = `${match.timHome}-vs-${match.timAway}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const filename = `singacala-${wk ? `pekan${wk}-` : ''}${slug}.ics`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast(t('cal_toast_title', {}, lang), t('cal_toast_ics_msg', {}, lang), '📅', 3500);
  return true;
}

let countdownIntervalId = null;

function findNextPsgcUpcomingMatch() {
  if (!Array.isArray(state.fixturesData) || state.fixturesData.length === 0) return null;
  const sortedWeeks = [...state.fixturesData].sort((a, b) => a.pekan - b.pekan);
  let fallbackMatch = null;

  for (const w of sortedWeeks) {
    for (const m of w.pertandingan || []) {
      if (m.grup !== 'Grup A' || m.status === 'FT') continue;
      const parsed = parseMatchKickoffDate(m.tanggal, m.waktu);
      if (!parsed) continue;
      const candidate = { ...m, weekNum: w.pekan, pekan: w.pekan, _parsed: parsed };
      if (!fallbackMatch) fallbackMatch = candidate;
      const isPsgc =
        (m.timHome && m.timHome.toLowerCase().includes('psgc')) ||
        (m.timAway && m.timAway.toLowerCase().includes('psgc'));
      if (isPsgc) return candidate;
    }
  }
  return fallbackMatch;
}

export function renderFixturesCountdownBanner() {
  const banner = document.getElementById('fixtures-countdown-banner');
  if (!banner) return;

  if (countdownIntervalId) {
    clearInterval(countdownIntervalId);
    countdownIntervalId = null;
  }

  const nextMatch = findNextPsgcUpcomingMatch();
  if (!nextMatch) {
    banner.style.display = 'none';
    banner.innerHTML = '';
    return;
  }

  banner.style.display = '';
  const lang = getLanguage();
  const isEn = lang === 'en';
  const isPsgcHome = nextMatch.timHome && nextMatch.timHome.toLowerCase().includes('psgc');
  const venueLabel = isPsgcHome ? t('psgc_strip_home', {}, lang) : t('psgc_strip_away', {}, lang);
  const weekLabel = isEn ? `MW ${nextMatch.weekNum}` : `Pekan ${nextMatch.weekNum}`;
  const formattedDate = formatMatchDate(nextMatch.tanggal, lang) || nextMatch.tanggal;
  const kickoffStr = nextMatch.waktu ? `${nextMatch.waktu} WIB` : '';
  const metaLine = [formattedDate, kickoffStr, nextMatch.stadion].filter(Boolean).join(' • ');
  const gcalUrl = buildGoogleCalendarUrl(nextMatch);

  banner.innerHTML = `
    <div class="fixtures-cd-inner">
      <div class="fixtures-cd-info">
        <div class="fixtures-cd-tags">
          <span class="fixtures-cd-badge">${t('cd_badge_label', {}, lang)}</span>
          <span class="fixtures-cd-chip">${weekLabel}</span>
          <span class="fixtures-cd-chip ${isPsgcHome ? 'home' : 'away'}">${venueLabel}</span>
        </div>
        <div class="fixtures-cd-matchup">
          <span class="fixtures-cd-team ${isPsgcHome ? 'is-psgc' : ''}">
            <img src="${nextMatch.logoHome || ''}" alt="${nextMatch.timHome}" class="fixtures-cd-logo" loading="lazy" onerror="this.style.opacity='0.2'">
            <span>${nextMatch.timHome}</span>
          </span>
          <span class="fixtures-cd-vs">VS</span>
          <span class="fixtures-cd-team ${!isPsgcHome ? 'is-psgc' : ''}">
            <img src="${nextMatch.logoAway || ''}" alt="${nextMatch.timAway}" class="fixtures-cd-logo" loading="lazy" onerror="this.style.opacity='0.2'">
            <span>${nextMatch.timAway}</span>
          </span>
        </div>
        <div class="fixtures-cd-meta">${metaLine}</div>
      </div>

      <div class="fixtures-cd-timer" id="fixtures-cd-timer" aria-label="${t('cd_badge_label', {}, lang)}">
        <div class="cd-unit"><strong id="cd-days">--</strong><span>${t('cd_unit_days', {}, lang)}</span></div>
        <span class="cd-sep">:</span>
        <div class="cd-unit"><strong id="cd-hours">--</strong><span>${t('cd_unit_hours', {}, lang)}</span></div>
        <span class="cd-sep">:</span>
        <div class="cd-unit"><strong id="cd-mins">--</strong><span>${t('cd_unit_mins', {}, lang)}</span></div>
        <span class="cd-sep">:</span>
        <div class="cd-unit"><strong id="cd-secs">--</strong><span>${t('cd_unit_secs', {}, lang)}</span></div>
      </div>

      <div class="fixtures-cd-actions">
        ${
          gcalUrl
            ? `<a href="${gcalUrl}" target="_blank" rel="noopener" class="fixtures-cd-btn secondary" id="btn-cd-gcal">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                <span>${t('cal_btn_google', {}, lang)}</span>
              </a>`
            : ''
        }
        <button type="button" class="fixtures-cd-btn secondary" id="btn-cd-ics">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span>${t('cal_ics_short', {}, lang)}</span>
        </button>
        <button type="button" class="fixtures-cd-btn primary" id="btn-cd-detail">
          <span>${t('cd_btn_detail', {}, lang)}</span>
        </button>
      </div>
    </div>
  `;

  const targetMs = nextMatch._parsed.startDate.getTime();
  const elDays = document.getElementById('cd-days');
  const elHours = document.getElementById('cd-hours');
  const elMins = document.getElementById('cd-mins');
  const elSecs = document.getElementById('cd-secs');
  const timerWrap = document.getElementById('fixtures-cd-timer');

  const updateTick = () => {
    const diff = targetMs - Date.now();
    if (diff <= 0) {
      if (timerWrap) {
        timerWrap.innerHTML = `<span class="cd-matchday-pill">${t('cd_live_now', {}, lang)}</span>`;
      }
      if (countdownIntervalId) {
        clearInterval(countdownIntervalId);
        countdownIntervalId = null;
      }
      return;
    }
    const totalSec = Math.floor(diff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (elDays) elDays.textContent = pad(d);
    if (elHours) elHours.textContent = pad(h);
    if (elMins) elMins.textContent = pad(m);
    if (elSecs) elSecs.textContent = pad(s);
  };

  updateTick();
  countdownIntervalId = setInterval(updateTick, 1000);

  const btnIcs = document.getElementById('btn-cd-ics');
  if (btnIcs) btnIcs.addEventListener('click', () => downloadMatchIcs(nextMatch));

  const btnDetail = document.getElementById('btn-cd-detail');
  if (btnDetail) btnDetail.addEventListener('click', () => openMatchDetail(nextMatch));
}

export function renderFixturesStream() {
  const container = document.getElementById('fixtures-matches-stream');
  const dateRangeLabel = document.getElementById('date-range-label');
  const lang = getLanguage();
  const isEn = lang === 'en';

  if (!container) return;

  renderFixturesCountdownBanner();

  if (!state.fixturesData || state.fixturesData.length === 0) {
    container.innerHTML = `<div class="search-empty-prompt">${isEn ? 'Fixtures schedule not available yet.' : 'Jadwal pertandingan belum tersedia.'}</div>`;
    renderMatchweekCarousel();
    return;
  }

  // Determine which weeks to show based on Matchweek filter
  let weeksToShow = [];
  if (state.selectedPeriod === 'all') {
    weeksToShow = [...state.fixturesData];
  } else {
    const singleWeek = state.fixturesData.find((w) => w.pekan === state.currentWeek);
    if (singleWeek) weeksToShow.push(singleWeek);
  }

  // Extract all matches and apply club filter
  let allMatches = [];
  weeksToShow.forEach((w) => {
    if (w.pertandingan) {
      w.pertandingan.forEach((m) => {
        allMatches.push({ ...m, weekNum: w.pekan });
      });
    }
  });

  // Filter solely to Grup A matches
  allMatches = allMatches.filter((m) => m.grup === 'Grup A');

  if (state.selectedClubFilter !== 'all') {
    allMatches = allMatches.filter(
      (m) =>
        matchClubs(m.timHome, state.selectedClubFilter) ||
        matchClubs(m.timAway, state.selectedClubFilter)
    );
  }

  // Compute Matchweek label for dateRangeLabel
  if (dateRangeLabel) {
    if (state.selectedPeriod === 'all') {
      dateRangeLabel.textContent = isEn
        ? `All Matchweeks (1–${state.totalWeeks})`
        : `Semua Pekan (1–${state.totalWeeks})`;
    } else {
      dateRangeLabel.textContent = isEn
        ? `Matchweek ${state.currentWeek}`
        : `Pekan ${state.currentWeek}`;
    }
  }

  if (allMatches.length === 0) {
    container.innerHTML = `
      <div class="search-empty-prompt">
        <p style="font-size: 16px; font-weight: 700; color: #fff; margin-bottom: 6px;">${isEn ? 'No Matches Found' : 'Tidak Ada Pertandingan Ditemukan'}</p>
        <p>${isEn ? 'No matches found for the selected matchweek and club filter.' : 'Tidak ada laga untuk filter pekan dan klub yang dipilih.'}</p>
      </div>
    `;
    renderMatchweekCarousel();
    return;
  }

  // Render matches list
  const html = `
    <div class="match-cards-list">
      ${allMatches
      .map((m) => {
        const isFinished = m.status === 'FT';
        const tbdLabel = isEn ? 'TBD' : 'Jadwal Menyusul';
        const timeStr = m.waktu
          ? `${m.waktu} WIB KO`
          : (isFinished ? '15:30 WIB KO' : tbdLabel);

        const formattedDate = formatMatchDate(m.tanggal, lang);
        const scheduleLabel = formattedDate
          ? (timeStr === tbdLabel ? `${formattedDate} - ${tbdLabel}` : `${formattedDate} - ${timeStr}`)
          : timeStr;

        const scoreCenterHtml = isFinished
          ? `
              <div class="match-score-center">
                <span class="score-digit">${m.skorHome}</span>
                <span class="match-status-label">${isEn ? 'FT' : 'SELESAI'}</span>
                <span class="score-digit">${m.skorAway}</span>
              </div>
            `
          : `
              <div class="match-score-center">
                <span class="match-vs-label">VS</span>
              </div>
            `;

        const stadiumName = m.stadion ? m.stadion.toUpperCase() : 'STADION UTAMA';
        const isPsgcMatch =
          (m.timHome && m.timHome.toLowerCase().includes('psgc')) ||
          (m.timAway && m.timAway.toLowerCase().includes('psgc'));

        return `
            <div class="match-card-row ${isPsgcMatch ? 'psgc-match match-psgc' : ''}" data-home="${m.timHome}" data-away="${m.timAway}" role="button" tabindex="0" aria-label="${m.timHome} vs ${m.timAway}">
              <div class="match-ko-time">${scheduleLabel}</div>
              <div class="match-teams-score-line">
                <!-- Home Team -->
                <div class="team-side home">
                  <span class="match-team-name">${m.timHome}</span>
                  <img src="${m.logoHome}" alt="${m.timHome}" class="match-team-logo" loading="lazy" onerror="this.style.opacity='0.2'">
                </div>

                <!-- Score Center -->
                ${scoreCenterHtml}

                <!-- Away Team -->
                <div class="team-side away">
                  <img src="${m.logoAway}" alt="${m.timAway}" class="match-team-logo" loading="lazy" onerror="this.style.opacity='0.2'">
                  <span class="match-team-name">${m.timAway}</span>
                </div>
              </div>
              <div class="match-stadium-name">${stadiumName}</div>
            </div>
          `;
      })
      .join('')}
    </div>
  `;

  container.innerHTML = html;

  // Attach click listener to each match card to open Match Detail Bottom Sheet
  container.querySelectorAll('.match-card-row').forEach((card, idx) => {
    const matchData = allMatches[idx];
    if (matchData) {
      card.addEventListener('click', () => {
        openMatchDetail(matchData);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openMatchDetail(matchData);
        }
      });
    }
  });

  renderMatchweekCarousel();
}

// Swipeable Matchweek Carousel (Pekan 1–27)
export function renderMatchweekCarousel() {
  const track = document.getElementById('matchweek-carousel-track');
  if (!track) return;

  const total = state.totalWeeks || 18;
  const isAll = state.selectedPeriod === 'all';
  const lang = getLanguage();

  let html = `
    <button type="button" class="matchweek-carousel-chip ${isAll ? 'active' : ''}" data-week="all" role="tab" aria-selected="${isAll}">
      ${t('carousel_all', {}, lang)}
    </button>
  `;

  for (let w = 1; w <= total; w++) {
    const isActive = !isAll && state.currentWeek === w;
    html += `
      <button type="button" class="matchweek-carousel-chip ${isActive ? 'active' : ''}" data-week="${w}" role="tab" aria-selected="${isActive}">
        ${t('carousel_week', { week: w }, lang)}
      </button>
    `;
  }

  track.innerHTML = html;

  track.querySelectorAll('.matchweek-carousel-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const val = chip.getAttribute('data-week');
      if (val === 'all') {
        state.selectedPeriod = 'all';
      } else {
        state.selectedPeriod = 'single';
        state.currentWeek = parseInt(val, 10);
      }
      syncMatchweekDropdownText();
      renderFixturesStream();
    });
  });

  // Smooth auto-centering of active chip
  const activeChip = track.querySelector('.matchweek-carousel-chip.active');
  if (activeChip) {
    try {
      activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    } catch (_) {
      // fallback for older browsers
    }
  }
}

// Match Detail Bottom Sheet / Modal
export function openMatchDetail(match) {
  const backdrop = document.getElementById('match-detail-backdrop');
  const body = document.getElementById('match-detail-body');
  const statusPill = document.getElementById('match-detail-status-pill');
  const weekPill = document.getElementById('match-detail-week-pill');
  if (!backdrop || !body) return;

  const lang = getLanguage();
  const isEn = lang === 'en';
  const isFinished = match.status === 'FT';

  if (statusPill) {
    statusPill.textContent = isFinished ? (isEn ? 'FT' : 'SELESAI') : (isEn ? 'UPCOMING' : 'MENDATANG');
  }
  if (weekPill) {
    weekPill.textContent = match.weekNum ? (isEn ? `MATCHWEEK ${match.weekNum}` : `PEKAN ${match.weekNum}`) : (isEn ? 'MATCH DETAIL' : 'DETAIL LAGA');
  }

  // Standings ranks and stats
  const standings = state.standingsData && state.standingsData.klasemen ? state.standingsData.klasemen : [];
  const homeStanding = standings.find((t) => matchClubs(t.klub, match.timHome));
  const awayStanding = standings.find((t) => matchClubs(t.klub, match.timAway));

  // Find Head-to-Head matches from fixturesData
  const h2hMatches = [];
  if (Array.isArray(state.fixturesData)) {
    state.fixturesData.forEach((w) => {
      if (Array.isArray(w.pertandingan)) {
        w.pertandingan.forEach((m) => {
          if (
            m.status === 'FT' &&
            ((matchClubs(m.timHome, match.timHome) && matchClubs(m.timAway, match.timAway)) ||
              (matchClubs(m.timHome, match.timAway) && matchClubs(m.timAway, match.timHome)))
          ) {
            h2hMatches.push({ ...m, weekNum: w.pekan });
          }
        });
      }
    });
  }

  // Recent Form (Last 5 matches)
  const homeForm = (state.teamsFormMap && state.teamsFormMap[homeStanding ? homeStanding.klub : match.timHome]) || [];
  const awayForm = (state.teamsFormMap && state.teamsFormMap[awayStanding ? awayStanding.klub : match.timAway]) || [];
  const last5Home = homeForm.slice(-5);
  const last5Away = awayForm.slice(-5);

  const formattedDate = formatMatchDate(match.tanggal, lang) || match.tanggal || (isEn ? 'TBD' : 'Menyusul');
  const stadiumName = match.stadion ? match.stadion.toUpperCase() : (isEn ? 'MAIN STADIUM' : 'STADION UTAMA');
  const kickoffTime = match.waktu ? `${match.waktu} WIB` : (isFinished ? '15:30 WIB' : (isEn ? 'TBD' : 'Jadwal Menyusul'));
  const broadcastName = match.siaran && match.siaran.nama ? match.siaran.nama : (isEn ? 'Official Broadcast' : 'Siaran Resmi');
  const broadcastLogo = match.siaran && match.siaran.logo ? `<img src="${match.siaran.logo}" alt="${broadcastName}" style="height: 18px; max-width: 60px; object-fit: contain;">` : '';

  const renderFormPills = (list) => {
    if (!list || list.length === 0) return `<span style="color: var(--text-dim); font-size: 11px;">-</span>`;
    return list.map((item, idx) => {
      const isLatest = idx === list.length - 1;
      const res = item.result || 'D';
      const resClass = res.toLowerCase();
      const oppLabel = item.opponent ? `vs ${item.opponent}` : '';
      const sc = item.score ? `(${item.score})` : '';
      const mwTitle = isEn ? `Matchweek ${item.pekan}: ${oppLabel} ${sc}` : `Pekan ${item.pekan}: ${oppLabel} ${sc}`;
      return `<span class="form-circle ${resClass} ${isLatest ? 'latest' : ''}" title="${mwTitle.trim()}">${res}</span>`;
    }).join('');
  };

  const renderModalDualBar = (valA, valB) => {
    const a = Math.max(0, Number(valA) || 0);
    const b = Math.max(0, Number(valB) || 0);
    const total = a + b;
    const pctA = total > 0 ? Math.round((a / total) * 100) : 50;
    const pctB = 100 - pctA;
    return `
      <div class="psgc-dual-bar-track">
        <div class="psgc-dual-bar-psgc" style="width: ${pctA}%"></div>
        <div class="psgc-dual-bar-opp" style="width: ${pctB}%"></div>
      </div>
    `;
  };

  const homeAvgGf = homeStanding && homeStanding.main ? (homeStanding.gf / homeStanding.main).toFixed(1) : '0.0';
  const awayAvgGf = awayStanding && awayStanding.main ? (awayStanding.gf / awayStanding.main).toFixed(1) : '0.0';
  const homeAvgGa = homeStanding && homeStanding.main ? (homeStanding.ga / homeStanding.main).toFixed(1) : '0.0';
  const awayAvgGa = awayStanding && awayStanding.main ? (awayStanding.ga / awayStanding.main).toFixed(1) : '0.0';
  const homePts = homeStanding ? homeStanding.poin : 0;
  const awayPts = awayStanding ? awayStanding.poin : 0;

  const statCompareSectionHtml = (homeStanding && awayStanding)
    ? `
      <div class="match-detail-section">
        <div class="match-detail-section-title">
          <span>${isEn ? 'Season Stats Comparison' : 'Komparasi Statistik Musim'}</span>
        </div>
        <div class="match-detail-card-panel match-detail-comp-panel">
          <div class="match-detail-comp-item">
            <div class="match-detail-comp-row">
              <strong>${homePts}</strong>
              <span>${isEn ? 'Total Points' : 'Total Poin'}</span>
              <strong>${awayPts}</strong>
            </div>
            ${renderModalDualBar(homePts, awayPts)}
          </div>
          <div class="match-detail-comp-item">
            <div class="match-detail-comp-row">
              <strong>${homeAvgGf}</strong>
              <span>${isEn ? 'Goals Scored / Match' : 'Gol Memasukkan / Laga'}</span>
              <strong>${awayAvgGf}</strong>
            </div>
            ${renderModalDualBar(homeAvgGf, awayAvgGf)}
          </div>
          <div class="match-detail-comp-item">
            <div class="match-detail-comp-row">
              <strong>${homeAvgGa}</strong>
              <span>${isEn ? 'Goals Conceded / Match' : 'Gol Kebobolan / Laga'}</span>
              <strong>${awayAvgGa}</strong>
            </div>
            ${renderModalDualBar(homeAvgGa, awayAvgGa)}
          </div>
        </div>
      </div>
    `
    : '';

  const h2hHtml = h2hMatches.length > 0
    ? h2hMatches.map((h) => {
      const hDate = formatMatchDate(h.tanggal, lang) || `Pekan ${h.weekNum}`;
      return `
          <div class="h2h-item-row">
            <div style="display: flex; flex-direction: column;">
              <span style="font-weight: 700; color: #fff;">${h.timHome} vs ${h.timAway}</span>
              <span class="h2h-date">${hDate}</span>
            </div>
            <span class="h2h-score-badge">${h.skorHome} - ${h.skorAway}</span>
          </div>
        `;
    }).join('')
    : `<div style="color: var(--text-muted); font-size: 12px; padding: 4px 0;">${t('match_detail_no_h2h', {}, lang)}</div>`;

  const scoreDigitsHtml = isFinished
    ? `
      <div class="match-detail-score-digits">
        <span>${match.skorHome}</span>
        <span class="match-detail-score-divider">-</span>
        <span>${match.skorAway}</span>
      </div>
    `
    : `<div class="match-detail-vs-badge">${isEn ? 'VS' : 'VS'}</div>`;

  const gcalUrl = !isFinished ? buildGoogleCalendarUrl(match) : null;
  const calendarSectionHtml =
    !isFinished && gcalUrl
      ? `
        <div class="match-detail-section match-detail-calendar-section">
          <div class="match-detail-section-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>${t('cal_section_title', {}, lang)}</span>
          </div>
          <div class="match-detail-cal-actions">
            <a href="${gcalUrl}" target="_blank" rel="noopener" class="match-detail-cal-btn google" id="btn-md-gcal">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <span>${t('cal_btn_google', {}, lang)}</span>
            </a>
            <button type="button" class="match-detail-cal-btn ics" id="btn-md-ics">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>${t('cal_btn_ics', {}, lang)}</span>
            </button>
          </div>
        </div>
      `
      : '';

  body.innerHTML = `
    <!-- Scoreboard -->
    <div class="match-detail-scoreboard">
      <!-- Home -->
      <div class="match-detail-team">
        <img src="${match.logoHome}" alt="${match.timHome}" class="match-detail-team-logo" loading="lazy" onerror="this.style.opacity='0.2'">
        <span class="match-detail-team-name">${match.timHome}</span>
      </div>

      <!-- Center Score -->
      <div class="match-detail-score-box">
        ${scoreDigitsHtml}
      </div>

      <!-- Away -->
      <div class="match-detail-team">
        <img src="${match.logoAway}" alt="${match.timAway}" class="match-detail-team-logo" loading="lazy" onerror="this.style.opacity='0.2'">
        <span class="match-detail-team-name">${match.timAway}</span>
      </div>
    </div>

    <!-- Match Information Grid -->
    <div class="match-detail-info-grid">
      <div class="match-detail-info-card">
        <span class="match-detail-info-label">${t('match_detail_kickoff', {}, lang)}</span>
        <span class="match-detail-info-val">${formattedDate} • ${kickoffTime}</span>
      </div>
      <div class="match-detail-info-card">
        <span class="match-detail-info-label">${t('match_detail_stadium', {}, lang)}</span>
        <span class="match-detail-info-val">${stadiumName}</span>
      </div>
      <div class="match-detail-info-card">
        <span class="match-detail-info-label">${t('match_detail_broadcast', {}, lang)}</span>
        <span class="match-detail-info-val">${broadcastLogo} ${broadcastName}</span>
      </div>
      <div class="match-detail-info-card">
        <span class="match-detail-info-label">${t('match_detail_standings_pos', {}, lang)}</span>
        <span class="match-detail-info-val">
          #${homeStanding ? homeStanding.posisi : '-'} (${homeStanding ? homeStanding.poin : 0} pts) vs #${awayStanding ? awayStanding.posisi : '-'} (${awayStanding ? awayStanding.poin : 0} pts)
        </span>
      </div>
    </div>

    ${calendarSectionHtml}

    <!-- Recent Form (Last 5) -->
    <div class="match-detail-section">
      <div class="match-detail-section-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
        <span>${t('match_detail_form', {}, lang)}</span>
      </div>
      <div class="match-detail-card-panel">
        <div class="match-detail-form-grid">
          <div class="match-detail-form-col">
            <span class="match-detail-form-team-label">${match.timHome}</span>
            <div class="form-badges-wrap" style="padding-top: 4px;">${renderFormPills(last5Home)}</div>
          </div>
          <div class="match-detail-form-col">
            <span class="match-detail-form-team-label">${match.timAway}</span>
            <div class="form-badges-wrap" style="padding-top: 4px;">${renderFormPills(last5Away)}</div>
          </div>
        </div>
      </div>
    </div>

    ${statCompareSectionHtml}

    <!-- Head-to-Head -->
    <div class="match-detail-section">
      <div class="match-detail-section-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
        <span>${t('match_detail_h2h', {}, lang)}</span>
      </div>
      <div class="match-detail-card-panel">
        ${h2hHtml}
      </div>
    </div>
  `;

  const mdIcsBtn = document.getElementById('btn-md-ics');
  if (mdIcsBtn) {
    mdIcsBtn.addEventListener('click', () => downloadMatchIcs(match));
  }

  backdrop.classList.add('show');
  document.body.style.overflow = 'hidden';
}

export function closeMatchDetail() {
  const backdrop = document.getElementById('match-detail-backdrop');
  if (backdrop) {
    backdrop.classList.remove('show');
    document.body.style.overflow = '';
  }
}

export function setupMatchDetailEvents() {
  const backdrop = document.getElementById('match-detail-backdrop');
  const closeBtn = document.getElementById('btn-close-match-detail');
  if (!backdrop) return;

  if (closeBtn) {
    closeBtn.addEventListener('click', closeMatchDetail);
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      closeMatchDetail();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop.classList.contains('show')) {
      closeMatchDetail();
    }
  });
}

// Populate Matchweeks Filter Dropdown
export function populateMatchweeksFilterMenu() {
  const menu = document.getElementById('period-menu');
  if (!menu) return;

  const isEn = getLanguage() === 'en';
  const total = state.totalWeeks || 18;
  let html = `
    <button class="dropdown-opt ${state.selectedPeriod === 'all' ? 'active' : ''}" data-week="all">${isEn ? 'All Matchweeks' : 'Semua Pekan'}</button>
  `;
  for (let w = 1; w <= total; w++) {
    html += `
      <button class="dropdown-opt ${state.selectedPeriod !== 'all' && state.currentWeek === w ? 'active' : ''}" data-week="${w}">${isEn ? `Matchweek ${w}` : `Pekan ${w}`}</button>
    `;
  }
  menu.innerHTML = html;

  menu.querySelectorAll('.dropdown-opt').forEach((opt) => {
    opt.addEventListener('click', () => {
      const val = opt.getAttribute('data-week');
      if (val === 'all') {
        state.selectedPeriod = 'all';
      } else {
        state.selectedPeriod = 'single';
        state.currentWeek = parseInt(val, 10);
      }
      syncMatchweekDropdownText();
      menu.classList.remove('show');
      renderFixturesStream();
    });
  });
}

export function syncMatchweekDropdownText() {
  const isEn = getLanguage() === 'en';
  const label = document.getElementById('selected-period-text');
  if (label) {
    label.textContent = state.selectedPeriod === 'all'
      ? (isEn ? 'All Matchweeks' : 'Semua Pekan')
      : (isEn ? `Matchweek ${state.currentWeek}` : `Pekan ${state.currentWeek}`);
  }
  const menu = document.getElementById('period-menu');
  if (menu) {
    menu.querySelectorAll('.dropdown-opt').forEach((opt) => {
      const val = opt.getAttribute('data-week');
      if (state.selectedPeriod === 'all') {
        opt.classList.toggle('active', val === 'all');
      } else {
        opt.classList.toggle('active', parseInt(val, 10) === state.currentWeek);
      }
    });
  }
}

// Populate Clubs Filter Dropdown
export function populateClubsFilterMenu() {
  const menu = document.getElementById('clubs-filter-menu');
  if (!menu || !state.standingsData || !state.standingsData.klasemen) return;

  const isEn = getLanguage() === 'en';
  const clubs = state.standingsData.klasemen.map((t) => t.klub).sort();

  const selectedClubText = document.getElementById('selected-club-text');
  if (selectedClubText && state.selectedClubFilter === 'all') {
    selectedClubText.textContent = isEn ? 'All Clubs' : 'Semua Klub';
  }

  menu.innerHTML = `
    <button class="dropdown-opt ${state.selectedClubFilter === 'all' ? 'active' : ''}" data-club="all">${isEn ? 'All Clubs (Group A)' : 'Semua Klub (Grup A)'}</button>
    ${clubs
      .map(
        (c) => `
        <button class="dropdown-opt ${state.selectedClubFilter === c ? 'active' : ''}" data-club="${c}">${c}</button>
      `
      )
      .join('')}
  `;

  menu.querySelectorAll('.dropdown-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      const club = btn.getAttribute('data-club');
      state.selectedClubFilter = club;
      document.getElementById('selected-club-text').textContent =
        club === 'all' ? (isEn ? 'All Clubs' : 'Semua Klub') : club;
      menu.querySelectorAll('.dropdown-opt').forEach((o) => o.classList.remove('active'));
      btn.classList.add('active');
      menu.classList.remove('show');
      renderFixturesStream();
    });
  });
}

