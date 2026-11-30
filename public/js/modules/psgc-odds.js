// ==========================================================================
// PSGC CIAMIS ODDS & ANALYSIS MODULE
// Pure analytical module decoupled from simulation trials (simState).
// Adheres strictly to J.League Flat Dark Monochrome Athletic Design System.
// ==========================================================================

import { state } from './state.js';
import { generateRealisticScore } from './simulation.js';
import { getMatchPairs } from './round3-regulasi.js';
import { formatMatchDate, getLanguage, t } from './i18n.js';

/**
 * Club Logo Registry for Putaran 2 Match Cards
 */
const CLUB_LOGOS = {
  'PSGC Ciamis': 'https://assets.ileague.id/uploads/images/logo/96/h/50/204.png',
  'PERSIKU KUDUS': 'https://assets.ileague.id/uploads/images/logo/96/h/50/49.png',
  'PERSIKU': 'https://assets.ileague.id/uploads/images/logo/96/h/50/49.png',
  'PSIS SEMARANG': 'https://assets.ileague.id/uploads/images/logo/96/h/50/20.png',
  'PSPS PEKANBARU': 'https://assets.ileague.id/uploads/images/logo/96/h/50/2.png',
  'PERSIRAJA BANDA ACEH': 'https://assets.ileague.id/uploads/images/logo/96/h/50/4.png',
  'SEMEN PADANG FC': 'https://assets.ileague.id/uploads/images/logo/96/h/50/5.png',
  'SUMSEL UNITED': 'https://assets.ileague.id/uploads/images/logo/96/h/50/2409089.png',
  'PERSIKAD': 'https://assets.ileague.id/uploads/images/logo/96/h/50/2208194.png',
  'ADHYAKSA FC BEKASI': 'https://assets.ileague.id/uploads/images/logo/96/h/50/1817798767.png',
  'PSMS MEDAN': 'https://assets.ileague.id/uploads/images/logo/96/h/50/1.png'
};

/**
 * Baseline Putaran 2 PSGC Fixture Definitions with static tactical metadata
 */
const PSGC_PUTARAN_2_SCHEDULE = [
  {
    pekan: 10,
    tanggal: 'Sabtu, 21 November 2026',
    waktu: '19:00',
    opponent: 'PERSIKU KUDUS',
    opponentShort: 'Persiku',
    opponentPos: 10,
    isHome: true,
    venue: 'Stadion Galuh Ciamis',
    classification: 'calculated_win',
    isSixPointer: true,
    noteKey: 'psgc_notes_persiku'
  },
  {
    pekan: 11,
    tanggal: 'Minggu, 29 November 2026',
    waktu: '15:30',
    opponent: 'PSIS SEMARANG',
    opponentShort: 'PSIS',
    opponentPos: 4,
    isHome: false,
    venue: 'Stadion Jatidiri',
    classification: 'tough',
    isSixPointer: false,
    noteKey: 'psgc_notes_psis'
  },
  {
    pekan: 12,
    tanggal: 'Minggu, 6 Desember 2026',
    waktu: '19:00',
    opponent: 'PSPS PEKANBARU',
    opponentShort: 'PSPS',
    opponentPos: 1,
    isHome: true,
    venue: 'Stadion Galuh Ciamis',
    classification: 'tough',
    isSixPointer: false,
    noteKey: 'psgc_notes_psps'
  },
  {
    pekan: 13,
    tanggal: 'Jumat, 11 Desember 2026',
    waktu: '15:30',
    opponent: 'PERSIRAJA BANDA ACEH',
    opponentShort: 'Persiraja',
    opponentPos: 7,
    isHome: true,
    venue: 'Stadion Galuh Ciamis',
    classification: 'tight',
    isSixPointer: true,
    noteKey: 'psgc_notes_persiraja'
  },
  {
    pekan: 14,
    tanggal: 'Jumat, 18 Desember 2026',
    waktu: '19:00',
    opponent: 'SEMEN PADANG FC',
    opponentShort: 'Semen Padang',
    opponentPos: 5,
    isHome: false,
    venue: 'Stadion Patriot Chandra Bhaga',
    classification: 'tough',
    isSixPointer: false,
    noteKey: 'psgc_notes_semen_padang'
  },
  {
    pekan: 15,
    tanggal: 'Sabtu, 9 Januari 2027',
    waktu: '15:30',
    opponent: 'SUMSEL UNITED',
    opponentShort: 'Sumsel United',
    opponentPos: 6,
    isHome: false,
    venue: 'Stadion Gelora Sriwijaya Jakabaring',
    classification: 'tight',
    isSixPointer: false,
    noteKey: 'psgc_notes_sumsel'
  },
  {
    pekan: 16,
    tanggal: 'Jumat, 15 Januari 2027',
    waktu: '19:00',
    opponent: 'PERSIKAD',
    opponentShort: 'Persikad',
    opponentPos: 3,
    isHome: true,
    venue: 'Stadion Galuh Ciamis',
    classification: 'tight',
    isSixPointer: false,
    noteKey: 'psgc_notes_persikad'
  },
  {
    pekan: 17,
    tanggal: 'Sabtu, 23 Januari 2027',
    waktu: '15:30',
    opponent: 'ADHYAKSA FC BEKASI',
    opponentShort: 'Adhyaksa FC',
    opponentPos: 8,
    isHome: true,
    venue: 'Stadion Galuh Ciamis',
    classification: 'calculated_win',
    isSixPointer: true,
    noteKey: 'psgc_notes_adhyaksa'
  },
  {
    pekan: 18,
    tanggal: 'Sabtu, 30 Januari 2027',
    waktu: '15:30',
    opponent: 'PSMS MEDAN',
    opponentShort: 'PSMS',
    opponentPos: 2,
    isHome: false,
    venue: 'Stadion Utama Sumatera Utara',
    classification: 'tough',
    isSixPointer: false,
    noteKey: 'psgc_notes_psms'
  }
];

/**
 * Format stadium name cleanly for Indonesian and English prose without duplicating "Stadion" / "Stadium".
 */
function formatVenueForNarrative(venue, lang = 'id') {
  const raw = String(venue || '').trim();
  if (!raw) return lang === 'en' ? 'the match venue' : 'stadion pertandingan';
  if (lang === 'en') {
    const cleaned = raw.replace(/^stadion\s+/i, '').trim();
    if (/stadium$/i.test(cleaned)) return cleaned;
    return `${cleaned} Stadium`;
  }
  if (/^(stadion|gelora)\s+/i.test(raw)) return raw;
  return `Stadion ${raw}`;
}

/**
 * Format live standings rank into natural Indonesian / English football phrasing.
 */
function formatRankForNarrative(rank, lang = 'id') {
  const r = Number(rank) || 0;
  if (lang === 'en') {
    if (r === 1) return 'table leaders';
    if (r === 10) return 'bottom-placed';
    const suffix = r === 2 ? 'nd' : r === 3 ? 'rd' : 'th';
    return `${r}${suffix}-placed`;
  }
  if (r === 1) return 'pemuncak klasemen';
  if (r === 10) return 'juru kunci';
  return `peringkat ${r}`;
}

/**
 * Summarize the last 5 completed matches from a team's form history array.
 */
function summarizeRecentForm(formArr) {
  if (!Array.isArray(formArr) || formArr.length === 0) {
    return { count: 0, wins: 0, draws: 0, losses: 0, unbeaten: false, winless: false, hot: false };
  }
  const last5 = formArr.slice(-5);
  let wins = 0;
  let draws = 0;
  let losses = 0;
  last5.forEach((m) => {
    const res = (typeof m === 'object' && m.result ? m.result : String(m)).toUpperCase();
    if (res === 'W') wins++;
    else if (res === 'D') draws++;
    else if (res === 'L') losses++;
  });
  const count = wins + draws + losses;
  return {
    count,
    wins,
    draws,
    losses,
    unbeaten: count >= 3 && losses === 0,
    winless: count >= 3 && wins === 0,
    hot: count >= 3 && wins >= 3
  };
}

/**
 * Generate a 100% live, data-driven bilingual tactical preview narrative from official
 * standings, recent 5-match form, goals scored/conceded rates, H2H history, and table stakes.
 * Strictly zero emojis; adheres strictly to bilingual football terminology standards.
 */
export function generateDynamicTacticalNarrative(ctx) {
  const {
    isHome,
    venue,
    opponentShort,
    classification,
    isSixPointer,
    psgcRank,
    psgcStats,
    oppRank,
    oppStats,
    h2h,
    gapToSafeZone,
    leadOverDirectRelegation,
    p8Club,
    p10Club
  } = ctx;

  const oppName = opponentShort || 'Lawan';
  const venueId = formatVenueForNarrative(venue, 'id');
  const venueEn = formatVenueForNarrative(venue, 'en');
  const oppRankId = formatRankForNarrative(oppRank, 'id');
  const oppRankEn = formatRankForNarrative(oppRank, 'en');

  const psgcPts = Number(psgcStats?.poin ?? 0);
  const oppPts = Number(oppStats?.poin ?? 0);
  const ptsDiff = Math.abs(oppPts - psgcPts);

  const psgcAvgGf = Number(psgcStats?.avgGf ?? 0);
  const psgcAvgGa = Number(psgcStats?.avgGa ?? 0);
  const oppAvgGf = Number(oppStats?.avgGf ?? 0);
  const oppAvgGa = Number(oppStats?.avgGa ?? 0);

  const psgcForm = summarizeRecentForm(psgcStats?.form);
  const oppForm = summarizeRecentForm(oppStats?.form);

  // Sentence 1: Venue, Live Standings Position, Points Context & Match Stakes
  let s1Id = '';
  let s1En = '';

  if (isSixPointer) {
    const gapTextId = ptsDiff === 0
      ? 'dengan perolehan poin yang sama'
      : oppPts > psgcPts
        ? `dengan jarak hanya ${ptsDiff} poin di atas PSGC`
        : `yang kini tertinggal ${ptsDiff} poin dari PSGC`;
    const gapTextEn = ptsDiff === 0
      ? 'with both sides level on points'
      : oppPts > psgcPts
        ? `sitting just ${ptsDiff} ${ptsDiff === 1 ? 'point' : 'points'} ahead`
        : `currently trailing by ${ptsDiff} ${ptsDiff === 1 ? 'point' : 'points'}`;

    s1Id = isHome
      ? `Menjamu ${oppRankId} ${oppName} (${oppPts} poin) di ${venueId} merupakan laga 6 poin krusial bagi PSGC Ciamis (P${psgcRank}, ${psgcPts} poin) menghadapi rival langsung ${gapTextId}.`
      : `Bertandang ke ${venueId} menghadapi ${oppRankId} ${oppName} (${oppPts} poin) merupakan laga 6 poin krusial bagi PSGC Ciamis (P${psgcRank}, ${psgcPts} poin) melawan rival langsung ${gapTextId}.`;
    s1En = isHome
      ? `Hosting ${oppRankEn} ${oppName} (${oppPts} pts) at ${venueEn} is a pivotal six-pointer for PSGC Ciamis (P${psgcRank}, ${psgcPts} pts) against a direct rival ${gapTextEn}.`
      : `Traveling to ${venueEn} to face ${oppRankEn} ${oppName} (${oppPts} pts) is a pivotal six-pointer for PSGC Ciamis (P${psgcRank}, ${psgcPts} pts) against a direct rival ${gapTextEn}.`;
  } else if (classification === 'calculated_win') {
    s1Id = isHome
      ? `Menjamu ${oppRankId} ${oppName} (${oppPts} poin) di ${venueId} menjadi target menang realistis bagi PSGC Ciamis (P${psgcRank}, ${psgcPts} poin) untuk mengamankan 3 poin penuh di kandang.`
      : `Bertandang ke ${venueId} menghadapi ${oppRankId} ${oppName} (${oppPts} poin) membuka peluang target menang bagi PSGC Ciamis (P${psgcRank}, ${psgcPts} poin) untuk membawa pulang poin penuh.`;
    s1En = isHome
      ? `Hosting ${oppRankEn} ${oppName} (${oppPts} pts) at ${venueEn} presents a realistic win target for PSGC Ciamis (P${psgcRank}, ${psgcPts} pts) to secure all three points at home.`
      : `Visiting ${venueEn} to face ${oppRankEn} ${oppName} (${oppPts} pts) offers a realistic win target for PSGC Ciamis (P${psgcRank}, ${psgcPts} pts) to claim full points on the road.`;
  } else if (classification === 'tough') {
    const gapPhraseId = oppPts > psgcPts ? ` dengan selisih ${ptsDiff} poin di papan klasemen` : '';
    const gapPhraseEn = oppPts > psgcPts ? ` with a ${ptsDiff}-point gap in the standings` : '';
    s1Id = isHome
      ? `Menjamu ${oppRankId} ${oppName} (${oppPts} poin) di ${venueId}, PSGC Ciamis (P${psgcRank}, ${psgcPts} poin) menghadapi tantangan berat${gapPhraseId}.`
      : `Bertandang ke ${venueId} untuk menghadapi ${oppRankId} ${oppName} (${oppPts} poin), PSGC Ciamis (P${psgcRank}, ${psgcPts} poin) dihadapkan pada tantangan berat${gapPhraseId}.`;
    s1En = isHome
      ? `Hosting ${oppRankEn} ${oppName} (${oppPts} pts) at ${venueEn}, PSGC Ciamis (P${psgcRank}, ${psgcPts} pts) face a tough fixture${gapPhraseEn}.`
      : `Traveling to ${venueEn} to face ${oppRankEn} ${oppName} (${oppPts} pts), PSGC Ciamis (P${psgcRank}, ${psgcPts} pts) face a tough away fixture${gapPhraseEn}.`;
  } else {
    s1Id = isHome
      ? `Menjamu ${oppRankId} ${oppName} (${oppPts} poin) di ${venueId}, PSGC Ciamis (P${psgcRank}, ${psgcPts} poin) diprediksi menjalani laga ketat yang berimbang.`
      : `Bertandang ke ${venueId} menghadapi ${oppRankId} ${oppName} (${oppPts} poin), PSGC Ciamis (P${psgcRank}, ${psgcPts} poin) berupaya mencuri poin dalam laga ketat.`;
    s1En = isHome
      ? `Hosting ${oppRankEn} ${oppName} (${oppPts} pts) at ${venueEn}, PSGC Ciamis (P${psgcRank}, ${psgcPts} pts) face a tightly contested home fixture.`
      : `Traveling to ${venueEn} to meet ${oppRankEn} ${oppName} (${oppPts} pts), PSGC Ciamis (P${psgcRank}, ${psgcPts} pts) aim to earn points in an evenly matched away tie.`;
  }

  // Sentence 2: Live 5-Match Form + Attack/Defense Statistical Contrast
  const oppFormId = oppForm.count > 0
    ? ` (${oppForm.wins} menang, ${oppForm.draws} seri, ${oppForm.losses} kalah dalam ${oppForm.count} laga terakhir)`
    : '';
  const oppFormEn = oppForm.count > 0
    ? ` (${oppForm.wins}W-${oppForm.draws}D-${oppForm.losses}L in their last ${oppForm.count})`
    : '';

  const psgcAvgGfStr = psgcStats?.avgGf ?? psgcAvgGf.toFixed(1);
  const psgcAvgGaStr = psgcStats?.avgGa ?? psgcAvgGa.toFixed(1);
  const oppAvgGfStr = oppStats?.avgGf ?? oppAvgGf.toFixed(1);
  const oppAvgGaStr = oppStats?.avgGa ?? oppAvgGa.toFixed(1);

  let psgcFormClauseId = '';
  let psgcFormClauseEn = '';
  if (psgcForm.hot) {
    psgcFormClauseId = `sementara PSGC membawa tren positif (${psgcForm.wins} menang dari ${psgcForm.count} laga terakhir) dengan produktivitas ${psgcAvgGfStr} gol/laga`;
    psgcFormClauseEn = `while PSGC carry strong momentum (${psgcForm.wins} wins in their last ${psgcForm.count}) averaging ${psgcAvgGfStr} goals scored per match`;
  } else if (psgcForm.winless) {
    psgcFormClauseId = `sementara PSGC sedang memburu kemenangan perdana dalam ${psgcForm.count} laga terakhir dengan rata-rata ${psgcAvgGfStr} gol memasukkan dan ${psgcAvgGaStr} kebobolan per laga`;
    psgcFormClauseEn = `while PSGC are seeking a first win in ${psgcForm.count} matches, averaging ${psgcAvgGfStr} goals scored and ${psgcAvgGaStr} conceded per match`;
  } else if (psgcForm.count > 0) {
    psgcFormClauseId = `sementara PSGC mencatat ${psgcForm.wins}M-${psgcForm.draws}S-${psgcForm.losses}K dalam ${psgcForm.count} laga terakhir (${psgcAvgGfStr} gol memasukkan, ${psgcAvgGaStr} kebobolan per laga)`;
    psgcFormClauseEn = `while PSGC hold a ${psgcForm.wins}W-${psgcForm.draws}D-${psgcForm.losses}L run across their last ${psgcForm.count} (${psgcAvgGfStr} scored, ${psgcAvgGaStr} conceded per match)`;
  } else {
    psgcFormClauseId = `sementara PSGC mencatat rata-rata ${psgcAvgGfStr} gol memasukkan dan ${psgcAvgGaStr} kebobolan per laga`;
    psgcFormClauseEn = `while PSGC average ${psgcAvgGfStr} goals scored and ${psgcAvgGaStr} conceded per match`;
  }

  let s2Id = '';
  let s2En = '';
  if (oppAvgGa >= 1.6) {
    s2Id = `${oppName} memiliki lini belakang yang rentan dengan rata-rata kebobolan ${oppAvgGaStr} gol/laga${oppFormId}, ${psgcFormClauseId}.`;
    s2En = `${oppName} have struggled defensively, conceding ${oppAvgGaStr} goals per match${oppFormEn}, ${psgcFormClauseEn}.`;
  } else if (oppAvgGa <= 1.0 && oppAvgGf >= 1.4) {
    s2Id = `${oppName} tampil solid di kedua sisi dengan produktivitas ${oppAvgGfStr} gol/laga dan kebobolan hanya ${oppAvgGaStr} gol/laga${oppFormId}, ${psgcFormClauseId}.`;
    s2En = `${oppName} are balanced at both ends with ${oppAvgGfStr} goals scored and just ${oppAvgGaStr} conceded per match${oppFormEn}, ${psgcFormClauseEn}.`;
  } else if (oppAvgGa <= 1.0) {
    s2Id = `${oppName} memiliki pertahanan rapat yang hanya kebobolan ${oppAvgGaStr} gol/laga${oppFormId}, ${psgcFormClauseId}.`;
    s2En = `${oppName} boast a disciplined backline conceding only ${oppAvgGaStr} goals per match${oppFormEn}, ${psgcFormClauseEn}.`;
  } else if (oppAvgGf >= 1.7) {
    s2Id = `${oppName} datang dengan lini serang produktif berbekal ${oppAvgGfStr} gol/laga${oppFormId}, ${psgcFormClauseId}.`;
    s2En = `${oppName} bring a prolific attack averaging ${oppAvgGfStr} goals per match${oppFormEn}, ${psgcFormClauseEn}.`;
  } else {
    s2Id = `${oppName} mencatat rata-rata ${oppAvgGfStr} gol memasukkan dan ${oppAvgGaStr} kebobolan per laga${oppFormId}, ${psgcFormClauseId}.`;
    s2En = `${oppName} average ${oppAvgGfStr} goals scored and ${oppAvgGaStr} conceded per match${oppFormEn}, ${psgcFormClauseEn}.`;
  }

  // Sentence 3: Purely factual Head-to-Head + Current Standings Situation (zero tactical coaching jargon)
  let h2hClauseId = 'Pertandingan ini merupakan pertemuan perdana kedua tim musim ini';
  let h2hClauseEn = 'This match marks the first meeting between both sides this season';
  const lm = h2h && h2h.lastMeeting ? h2h.lastMeeting : null;
  if (lm) {
    if (lm.outcome === 'W') {
      h2hClauseId = `Pada pertemuan terakhir di Pekan ${lm.pekan}, PSGC mencatat kemenangan ${lm.psgcGoals}-${lm.oppGoals} atas ${oppName}`;
      h2hClauseEn = `In their last meeting in Matchweek ${lm.pekan}, PSGC recorded a ${lm.psgcGoals}-${lm.oppGoals} win over ${oppName}`;
    } else if (lm.outcome === 'D') {
      if (lm.psgcGoals === 0 && lm.oppGoals === 0) {
        h2hClauseId = `Pada pertemuan terakhir di Pekan ${lm.pekan}, kedua tim bermain imbang tanpa gol 0-0`;
        h2hClauseEn = `In their last meeting in Matchweek ${lm.pekan}, both sides played out a goalless 0-0 draw`;
      } else {
        h2hClauseId = `Pada pertemuan terakhir di Pekan ${lm.pekan}, kedua tim berbagi angka dengan skor ${lm.psgcGoals}-${lm.oppGoals}`;
        h2hClauseEn = `In their last meeting in Matchweek ${lm.pekan}, both sides shared the points in a ${lm.psgcGoals}-${lm.oppGoals} draw`;
      }
    } else {
      h2hClauseId = `Pada pertemuan terakhir di Pekan ${lm.pekan}, PSGC takluk ${lm.psgcGoals}-${lm.oppGoals} dari ${oppName}`;
      h2hClauseEn = `In their last meeting in Matchweek ${lm.pekan}, PSGC suffered a ${lm.psgcGoals}-${lm.oppGoals} defeat to ${oppName}`;
    }
  }

  let standingClauseId = '';
  let standingClauseEn = '';
  if (psgcRank === 9 && gapToSafeZone > 0) {
    const cushionId = leadOverDirectRelegation > 0
      ? ` dan unggul ${leadOverDirectRelegation} poin atas juru kunci (${p10Club})`
      : '';
    const cushionEn = leadOverDirectRelegation > 0
      ? ` while holding a ${leadOverDirectRelegation}-point cushion above bottom-placed ${p10Club}`
      : '';
    standingClauseId = `sementara di klasemen saat ini PSGC terpaut ${gapToSafeZone} poin dari zona aman (${p8Club})${cushionId}`;
    standingClauseEn = `while in the current standings PSGC sit ${gapToSafeZone} ${gapToSafeZone === 1 ? 'point' : 'points'} behind the Safe Zone (${p8Club})${cushionEn}`;
  } else if (psgcRank === 9 && gapToSafeZone === 0) {
    standingClauseId = `sementara di klasemen saat ini PSGC mengoleksi poin yang sama dengan batas zona aman (${p8Club})`;
    standingClauseEn = `while in the current standings PSGC sit level on points with the Safe Zone threshold (${p8Club})`;
  } else if (psgcRank === 10) {
    standingClauseId = `sementara di klasemen saat ini PSGC masih berada di dasar klasemen dan membutuhkan tambahan poin untuk beranjak dari zona degradasi langsung`;
    standingClauseEn = `while in the current standings PSGC remain at the foot of the table in need of points to climb out of direct relegation`;
  } else if (psgcRank <= 2) {
    standingClauseId = `sementara di klasemen saat ini PSGC berada di jalur papan atas klasemen`;
    standingClauseEn = `while in the current standings PSGC occupy a top-two promotion spot`;
  } else if (gapToSafeZone < 0) {
    const safeLead = Math.abs(gapToSafeZone);
    standingClauseId = `sementara di klasemen saat ini PSGC unggul ${safeLead} poin di dalam zona aman`;
    standingClauseEn = `while in the current standings PSGC hold a ${safeLead}-point buffer inside the Safe Zone`;
  } else {
    standingClauseId = `sementara di klasemen saat ini PSGC masih bersaing ketat di papan tengah dan bawah`;
    standingClauseEn = `while in the current standings PSGC remain in a tight battle for points`;
  }

  const s3Id = `${h2hClauseId}, ${standingClauseId}.`;
  const s3En = `${h2hClauseEn}, ${standingClauseEn}.`;

  return {
    id: `${s1Id} ${s2Id} ${s3Id}`,
    en: `${s1En} ${s2En} ${s3En}`
  };
}

/**
 * Compute concrete Win / Draw / Loss table impact scenarios for PSGC Ciamis
 * based on live official standings.
 */
export function buildMatchOutcomeScenarios(ctx) {
  const {
    psgcRank,
    psgcPoints,
    psgcGd,
    standings,
    p8Club,
    p10Club,
    gapToSafeZone
  } = ctx;

  const sorted = Array.isArray(standings)
    ? [...standings].sort((a, b) => (a.posisi || 99) - (b.posisi || 99))
    : [];

  const rivalAbove = sorted.find((t) => t.posisi === psgcRank - 1) || null;
  const secondAbove = sorted.find((t) => t.posisi === psgcRank - 2) || null;
  const rivalBelow = sorted.find((t) => t.posisi === psgcRank + 1) || null;
  const p8Team = sorted.find((t) => t.posisi === 8) || null;

  const winPts = psgcPoints + 3;
  const drawPts = psgcPoints + 1;
  const lossPts = psgcPoints;

  const aboveName = rivalAbove ? formatShortClubLabel(rivalAbove.klub) : p8Club;
  const secondAboveName = secondAbove ? formatShortClubLabel(secondAbove.klub) : '';
  const belowName = rivalBelow ? formatShortClubLabel(rivalBelow.klub) : p10Club;
  const p8Name = p8Team ? formatShortClubLabel(p8Team.klub) : p8Club;

  // --- WIN SCENARIO (+3 pts) ---
  let winId = '';
  let winEn = '';
  if (psgcRank === 9) {
    if (p8Team && winPts > p8Team.poin) {
      if (secondAbove && winPts > secondAbove.poin) {
        winId = `Koleksi naik menjadi ${winPts} poin. Berpeluang melompat ke zona aman (P8) hingga P${secondAbove.posisi}, menyalip ${p8Name} (${p8Team.poin} poin) dan ${secondAboveName} (${secondAbove.poin} poin) tergantung hasil laga mereka.`;
        winEn = `Moves to ${winPts} pts. Opens a path into the Safe Zone (P8) and potentially up to P${secondAbove.posisi}, overtaking ${p8Name} (${p8Team.poin} pts) and ${secondAboveName} (${secondAbove.poin} pts) depending on their results.`;
      } else if (secondAbove && winPts === secondAbove.poin) {
        winId = `Koleksi naik menjadi ${winPts} poin. Berpeluang naik ke zona aman (P8) menyalip ${p8Name} (${p8Team.poin} poin) sekaligus menyamai poin ${secondAboveName} (${secondAbove.poin} poin di P${secondAbove.posisi}).`;
        winEn = `Moves to ${winPts} pts. Opens a path into the Safe Zone (P8) past ${p8Name} (${p8Team.poin} pts) while pulling level with ${secondAboveName} (${secondAbove.poin} pts in P${secondAbove.posisi}).`;
      } else {
        winId = `Koleksi naik menjadi ${winPts} poin. Berpeluang langsung menembus zona aman (P8) menyalip ${p8Name} (${p8Team.poin} poin) apabila rival gagal menang.`;
        winEn = `Moves to ${winPts} pts. Opens a direct path into the Safe Zone (P8) past ${p8Name} (${p8Team.poin} pts) if the rival fails to win.`;
      }
    } else if (p8Team && winPts === p8Team.poin) {
      winId = `Koleksi naik menjadi ${winPts} poin. Menyamai perolehan poin ${p8Name} di batas zona aman (P8) dan membuka peluang naik peringkat jika unggul selisih gol.`;
      winEn = `Moves to ${winPts} pts. Pulls level with ${p8Name} on the Safe Zone threshold (P8) with a chance to climb on goal difference.`;
    } else {
      const remGap = (p8Team ? p8Team.poin : psgcPoints + gapToSafeZone) - winPts;
      winId = `Koleksi naik menjadi ${winPts} poin. Memangkas jarak dengan zona aman (${p8Name}) menjadi ${remGap} poin sekaligus menjauh dari ancaman degradasi langsung.`;
      winEn = `Moves to ${winPts} pts. Cuts the gap to the Safe Zone (${p8Name}) to ${remGap} ${remGap === 1 ? 'point' : 'points'} while pulling clear of direct relegation.`;
    }
  } else if (psgcRank === 10) {
    if (rivalAbove && winPts >= rivalAbove.poin) {
      winId = `Koleksi naik menjadi ${winPts} poin. Berpeluang lepas dari posisi juru kunci dengan menyamai atau menyalip ${aboveName} (${rivalAbove.poin} poin di P9).`;
      winEn = `Moves to ${winPts} pts. Creates an opening to leave bottom place by catching or overtaking ${aboveName} (${rivalAbove.poin} pts in P9).`;
    } else {
      winId = `Koleksi naik menjadi ${winPts} poin. Memangkas ketertinggalan dari peringkat 9 dan menjaga peluang lolos dari degradasi langsung.`;
      winEn = `Moves to ${winPts} pts. Trims the deficit to 9th place and keeps survival hopes alive.`;
    }
  } else if (rivalAbove && winPts >= rivalAbove.poin) {
    winId = `Koleksi naik menjadi ${winPts} poin. Berpeluang naik ke P${rivalAbove.posisi} menyalip ${aboveName} (${rivalAbove.poin} poin) serta memperkuat posisi di zona aman.`;
    winEn = `Moves to ${winPts} pts. Creates a chance to climb to P${rivalAbove.posisi} past ${aboveName} (${rivalAbove.poin} pts) and strengthen their Safe Zone standing.`;
  } else {
    winId = `Koleksi naik menjadi ${winPts} poin. Memperkokoh posisi di P${psgcRank} dan memperlebar jarak aman dari pesaing di bawahnya.`;
    winEn = `Moves to ${winPts} pts. Consolidates P${psgcRank} and widens the buffer over chasing clubs below.`;
  }

  // --- DRAW SCENARIO (+1 pt) ---
  let drawId = '';
  let drawEn = '';
  if (rivalAbove && drawPts > rivalAbove.poin) {
    drawId = `Koleksi menjadi ${drawPts} poin. Berpeluang menyalip ${aboveName} (${rivalAbove.poin} poin di P${rivalAbove.posisi}) apabila mereka kalah pada pekan ini.`;
    drawEn = `Moves to ${drawPts} pts. Could overtake ${aboveName} (${rivalAbove.poin} pts in P${rivalAbove.posisi}) if they lose this matchweek.`;
  } else if (rivalAbove && drawPts === rivalAbove.poin) {
    const gdPsgcStr = psgcGd > 0 ? `+${psgcGd}` : String(psgcGd);
    const gdRivStr = rivalAbove.gd > 0 ? `+${rivalAbove.gd}` : String(rivalAbove.gd);
    if (psgcGd < rivalAbove.gd) {
      drawId = `Koleksi menjadi ${drawPts} poin. Menyamai poin ${aboveName} (P${rivalAbove.posisi}), namun masih tertinggal selisih gol (${gdPsgcStr} vs ${gdRivStr}) sehingga posisi tetap bergantung pada kekalahan rival.`;
      drawEn = `Moves to ${drawPts} pts. Pulls level on points with ${aboveName} (P${rivalAbove.posisi}), though trailing on goal difference (${gdPsgcStr} vs ${gdRivStr}), leaving a climb dependent on a heavy rival loss.`;
    } else {
      drawId = `Koleksi menjadi ${drawPts} poin. Menyamai poin ${aboveName} (P${rivalAbove.posisi}) dengan keunggulan selisih gol (${gdPsgcStr} vs ${gdRivStr}) jika mereka kalah.`;
      drawEn = `Moves to ${drawPts} pts. Pulls level with ${aboveName} (P${rivalAbove.posisi}) holding the goal difference edge (${gdPsgcStr} vs ${gdRivStr}) if they lose.`;
    }
  } else if (rivalAbove) {
    const gapAfterDraw = rivalAbove.poin - drawPts;
    const belowNoteId = rivalBelow
      ? ` sambil menjaga jarak +${drawPts - rivalBelow.poin} poin atas ${belowName} (P${rivalBelow.posisi})`
      : '';
    const belowNoteEn = rivalBelow
      ? ` while keeping a +${drawPts - rivalBelow.poin}-point buffer over ${belowName} (P${rivalBelow.posisi})`
      : '';
    drawId = `Koleksi menjadi ${drawPts} poin. Masih tertinggal ${gapAfterDraw} poin dari ${aboveName} (P${rivalAbove.posisi})${belowNoteId}.`;
    drawEn = `Moves to ${drawPts} pts. Remains ${gapAfterDraw} ${gapAfterDraw === 1 ? 'point' : 'points'} behind ${aboveName} (P${rivalAbove.posisi})${belowNoteEn}.`;
  } else {
    drawId = `Koleksi menjadi ${drawPts} poin. Menambah tabungan poin untuk menjaga posisi di papan atas klasemen.`;
    drawEn = `Moves to ${drawPts} pts. Adds a valuable point to protect top spot in the table.`;
  }

  // --- LOSS SCENARIO (+0 pts) ---
  let lossId = '';
  let lossEn = '';
  const maxGapAbove = rivalAbove ? (rivalAbove.poin + 3) - lossPts : 0;
  const minLeadBelow = rivalBelow ? lossPts - (rivalBelow.poin + 3) : null;

  if (rivalAbove && rivalBelow) {
    if (minLeadBelow <= 0) {
      lossId = `Tertahan di ${lossPts} poin (P${psgcRank}). Jarak dari ${aboveName} (P${rivalAbove.posisi}) bisa melebar hingga ${maxGapAbove} poin, sekaligus rawan disalip ${belowName} (${rivalBelow.poin} poin) jika mereka menang.`;
      lossEn = `Remains on ${lossPts} pts (P${psgcRank}). The gap to ${aboveName} (P${rivalAbove.posisi}) could stretch to ${maxGapAbove} pts, while risking being overtaken by ${belowName} (${rivalBelow.poin} pts) if they win.`;
    } else {
      lossId = `Tertahan di ${lossPts} poin (P${psgcRank}). Jarak dari ${aboveName} (P${rivalAbove.posisi}) berpotensi melebar hingga ${maxGapAbove} poin jika rival menang, sementara keunggulan atas ${belowName} (${rivalBelow.poin} poin) bisa menyusut menjadi ${minLeadBelow} poin.`;
      lossEn = `Remains on ${lossPts} pts (P${psgcRank}). The gap to ${aboveName} (P${rivalAbove.posisi}) could widen to ${maxGapAbove} pts if they win, while the cushion over ${belowName} (${rivalBelow.poin} pts) could shrink to ${minLeadBelow} pts.`;
    }
  } else if (rivalAbove) {
    lossId = `Tertahan di ${lossPts} poin (P${psgcRank}). Ketertinggalan dari ${aboveName} (P${rivalAbove.posisi}) berpotensi melebar hingga ${maxGapAbove} poin apabila rival menang.`;
    lossEn = `Remains on ${lossPts} pts (P${psgcRank}). The deficit to ${aboveName} (P${rivalAbove.posisi}) could widen to ${maxGapAbove} pts if they win.`;
  } else if (rivalBelow) {
    lossId = `Tertahan di ${lossPts} poin (P1). Keunggulan atas ${belowName} (${rivalBelow.poin} poin di P2) berpotensi terpangkas apabila pesaing menang.`;
    lossEn = `Remains on ${lossPts} pts (P1). The lead over ${belowName} (${rivalBelow.poin} pts in P2) could narrow if the challenger wins.`;
  } else {
    lossId = `Tertahan di ${lossPts} poin tanpa tambahan angka pekan ini.`;
    lossEn = `Remains on ${lossPts} pts with no points gained this matchweek.`;
  }

  return {
    win: { pts: winPts, delta: '+3', id: winId, en: winEn },
    draw: { pts: drawPts, delta: '+1', id: drawId, en: drawEn },
    loss: { pts: lossPts, delta: '+0', id: lossId, en: lossEn }
  };
}

/**
 * Inspect fixtures on the same matchweek for the closest rival(s) directly above PSGC
 * (or directly below if PSGC is P1) and estimate their likely match outcome via Poisson model
 * — or report the actual FT score if that rival's match has already finished.
 */
export function computeRivalsAboveOutlook(standings, fixtures, pekan, psgcRank, psgcPoints, psgcOpponent) {
  if (!Array.isArray(standings) || !Array.isArray(fixtures)) return [];

  const sorted = [...standings].sort((a, b) => (a.posisi || 99) - (b.posisi || 99));
  const weekObj = fixtures.find((w) => Number(w.pekan) === Number(pekan));
  const weekMatches = weekObj && Array.isArray(weekObj.pertandingan) ? weekObj.pertandingan : [];

  // Select nearest rival directly above PSGC (plus 2nd rival above if within 4 pts or if 1st rival plays PSGC directly)
  const targetRivals = [];
  if (psgcRank > 1) {
    const r1 = sorted.find((t) => t.posisi === psgcRank - 1);
    const r2 = sorted.find((t) => t.posisi === psgcRank - 2);
    if (r1) targetRivals.push(r1);
    const r1IsPsgcOpp = r1 && normalizeClubKey(r1.klub) === normalizeClubKey(psgcOpponent);
    if (r2 && ((r2.poin - psgcPoints) <= 4 || r1IsPsgcOpp)) {
      targetRivals.push(r2);
    }
  } else {
    const rBelow = sorted.find((t) => t.posisi === 2);
    if (rBelow) targetRivals.push(rBelow);
  }

  return targetRivals.map((rival) => {
    const rivalKey = normalizeClubKey(rival.klub);
    const rivalShort = formatShortClubLabel(rival.klub);
    const rivalPos = rival.posisi;
    const rivalPts = rival.poin;

    // Check if rival faces PSGC directly this week
    if (rivalKey === normalizeClubKey(psgcOpponent)) {
      return {
        rivalName: rival.klub,
        rivalShort,
        rivalPos,
        rivalPts,
        isDirectVsPsgc: true,
        isFinished: false,
        matchup: {
          id: 'Menghadapi PSGC Ciamis secara langsung pekan ini',
          en: 'Facing PSGC Ciamis directly this matchweek'
        },
        probs: null,
        outlook: {
          id: `Hasil laga langsung ini sepenuhnya menentukan perubahan jarak poin PSGC dengan ${rivalShort}.`,
          en: `This direct head-to-head fixture directly determines the points gap between PSGC and ${rivalShort}.`
        }
      };
    }

    // Locate rival's match in this exact matchweek
    const match = weekMatches.find(
      (m) => normalizeClubKey(m.timHome) === rivalKey || normalizeClubKey(m.timAway) === rivalKey
    );

    if (!match) {
      return null;
    }

    const rivalIsHome = normalizeClubKey(match.timHome) === rivalKey;
    const oppRaw = rivalIsHome ? match.timAway : match.timHome;
    const oppTeam = findTeamInStandings(standings, oppRaw);
    const oppPos = oppTeam ? oppTeam.posisi : 5;
    const oppPts = oppTeam ? oppTeam.poin : 0;
    const oppShort = formatShortClubLabel(oppRaw);

    const venueTagId = rivalIsHome ? 'Kandang' : 'Tandang';
    const venueTagEn = rivalIsHome ? 'Home' : 'Away';

    if (isMatchFinished(match)) {
      const sh = Number(match.skorHome);
      const sa = Number(match.skorAway);
      const rivalGoals = rivalIsHome ? sh : sa;
      const oppGoals = rivalIsHome ? sa : sh;
      const outcome = rivalGoals > oppGoals ? 'W' : rivalGoals < oppGoals ? 'L' : 'D';
      const scoreText = `${rivalGoals}-${oppGoals}`;

      const outlookId = outcome === 'W'
        ? `Sudah selesai (FT ${scoreText}): ${rivalShort} meraih 3 poin penuh atas ${oppShort}.`
        : outcome === 'D'
          ? `Sudah selesai (FT ${scoreText}): ${rivalShort} hanya menambah 1 poin saat bertemu ${oppShort}.`
          : `Sudah selesai (FT ${scoreText}): ${rivalShort} kalah dari ${oppShort}, membuka peluang bagi PSGC.`;
      const outlookEn = outcome === 'W'
        ? `Finished (FT ${scoreText}): ${rivalShort} secured all 3 points against ${oppShort}.`
        : outcome === 'D'
          ? `Finished (FT ${scoreText}): ${rivalShort} dropped 2 points in a draw against ${oppShort}.`
          : `Finished (FT ${scoreText}): ${rivalShort} lost to ${oppShort}, opening an opportunity for PSGC.`;

      return {
        rivalName: rival.klub,
        rivalShort,
        rivalPos,
        rivalPts,
        isDirectVsPsgc: false,
        isFinished: true,
        finishedScore: `${sh} - ${sa}`,
        finishedOutcome: outcome,
        matchup: {
          id: `vs P${oppPos} ${oppShort} (${venueTagId})`,
          en: `vs P${oppPos} ${oppShort} (${venueTagEn})`
        },
        probs: null,
        outlook: { id: outlookId, en: outlookEn }
      };
    }

    // Upcoming rival match: compute objective Poisson win/draw/loss probabilities
    const homeRank = rivalIsHome ? rivalPos : oppPos;
    const awayRank = rivalIsHome ? oppPos : rivalPos;
    const p = computeSingleMatchProbabilities(homeRank, awayRank, rivalIsHome);
    const rivalWinPct = p.psgcWin;
    const drawPct = p.draw;
    const rivalLossPct = p.oppWin;
    const dropPtsPct = +(drawPct + rivalLossPct).toFixed(1);

    let outlookId = '';
    let outlookEn = '';
    if (rivalLossPct >= 45) {
      outlookId = `Laga berat bagi ${rivalShort} melawan tim peringkat ${oppPos} (${oppPts} poin) dengan peluang kehilangan poin mencapai ${dropPtsPct}%.`;
      outlookEn = `Tough matchup for ${rivalShort} against P${oppPos} ${oppShort} (${oppPts} pts), carrying a ${dropPtsPct}% chance to drop points.`;
    } else if (rivalWinPct >= 48) {
      outlookId = `${rivalShort} cukup diunggulkan menang (${rivalWinPct}%) atas ${oppShort}, sehingga PSGC perlu mencuri poin agar jarak tidak melebar.`;
      outlookEn = `${rivalShort} are favored to win (${rivalWinPct}%) against ${oppShort}, making points important for PSGC to stay in touch.`;
    } else {
      outlookId = `Pertandingan cenderung berimbang dengan peluang ${rivalShort} kehilangan poin (seri/kalah) sebesar ${dropPtsPct}%.`;
      outlookEn = `Balanced fixture with a ${dropPtsPct}% combined chance for ${rivalShort} to drop points (draw or loss).`;
    }

    return {
      rivalName: rival.klub,
      rivalShort,
      rivalPos,
      rivalPts,
      oppShort,
      oppPos,
      oppPts,
      rivalIsHome,
      isDirectVsPsgc: false,
      isFinished: false,
      matchup: {
        id: `vs P${oppPos} ${oppShort} (${venueTagId})`,
        en: `vs P${oppPos} ${oppShort} (${venueTagEn})`
      },
      probs: {
        win: rivalWinPct,
        draw: drawPct,
        loss: rivalLossPct,
        dropPts: dropPtsPct
      },
      outlook: { id: outlookId, en: outlookEn }
    };
  }).filter(Boolean);
}

/**
 * Normalize club names so short/full aliases match reliably in H2H & standings lookups.
 */
function normalizeClubKey(name) {
  const upper = String(name || '').trim().toUpperCase();
  if (upper === 'PERSIKU' || upper === 'PERSIKU KUDUS') return 'PERSIKU KUDUS';
  if (upper === 'PSGC' || upper === 'PSGC CIAMIS') return 'PSGC CIAMIS';
  return upper;
}

/**
 * Retrieve match form history for a given team from state.teamsFormMap, fixtures, or standings.
 * Returns an array of match objects: [{ pekan, result: 'W'|'D'|'L', opponent, score, isHome }, ...]
 */
export function getTeamFormHistory(standings, fixtures, clubName) {
  if (typeof state !== 'undefined' && state && state.teamsFormMap) {
    const direct = state.teamsFormMap[clubName];
    if (Array.isArray(direct) && direct.length > 0) return direct;
    const norm = normalizeClubKey(clubName);
    const foundKey = Object.keys(state.teamsFormMap).find(k => normalizeClubKey(k) === norm);
    if (foundKey && Array.isArray(state.teamsFormMap[foundKey]) && state.teamsFormMap[foundKey].length > 0) {
      return state.teamsFormMap[foundKey];
    }
  }
  if (Array.isArray(fixtures) && fixtures.length > 0) {
    const norm = normalizeClubKey(clubName);
    const history = [];
    const sortedWeeks = [...fixtures].sort((a, b) => a.pekan - b.pekan);
    sortedWeeks.forEach((w) => {
      if (!Array.isArray(w.pertandingan)) return;
      w.pertandingan.forEach((m) => {
        if (!isMatchFinished(m)) return;
        const isH = normalizeClubKey(m.timHome) === norm;
        const isA = normalizeClubKey(m.timAway) === norm;
        if (!isH && !isA) return;
        const sh = Number(m.skorHome);
        const sa = Number(m.skorAway);
        const res = isH
          ? (sh > sa ? 'W' : sh < sa ? 'L' : 'D')
          : (sa > sh ? 'W' : sa < sh ? 'L' : 'D');
        history.push({
          pekan: w.pekan,
          result: res,
          opponent: isH ? m.timAway : m.timHome,
          score: isH ? `${sh} - ${sa}` : `${sa} - ${sh}`,
          isHome: isH
        });
      });
    });
    if (history.length > 0) return history;
  }
  const team = findTeamInStandings(standings, clubName);
  if (team && Array.isArray(team.form) && team.form.length > 0) {
    return team.form.map((f, idx) => (typeof f === 'object' ? f : { result: f, pekan: idx + 1, opponent: '', score: '' }));
  }
  return [];
}

/**
 * Determine whether a match object already has an official completed result.
 */
function isMatchFinished(m) {
  if (!m) return false;
  const hasScore =
    m.skorHome !== null &&
    m.skorHome !== undefined &&
    m.skorAway !== null &&
    m.skorAway !== undefined;
  return m.status ? m.status === 'FT' && hasScore : hasScore;
}

/**
 * Find a club in standings array using normalized club key matching.
 */
function findTeamInStandings(standings, clubName) {
  if (!Array.isArray(standings)) return null;
  const target = normalizeClubKey(clubName);
  return standings.find((t) => normalizeClubKey(t.klub) === target) || null;
}

/**
 * Format a clean short club display name for inline Hero/Roadmap subtexts.
 */
function formatShortClubLabel(name) {
  const upper = String(name || '').trim().toUpperCase();
  const map = {
    'PERSIKU KUDUS': 'Persiku',
    'PERSIKU': 'Persiku',
    'ADHYAKSA FC BEKASI': 'Adhyaksa FC',
    'PERSIRAJA BANDA ACEH': 'Persiraja',
    'SEMEN PADANG FC': 'Semen Padang',
    'SUMSEL UNITED': 'Sumsel United',
    'PSIS SEMARANG': 'PSIS',
    'PSPS PEKANBARU': 'PSPS',
    'PSMS MEDAN': 'PSMS',
    'PERSIKAD': 'Persikad',
    'PSGC CIAMIS': 'PSGC Ciamis'
  };
  return map[upper] || String(name || '').trim();
}

/**
 * Compute dynamic match classification, 6-pointer status, and bilingual notes
 * based on live standings while preserving baseline Pekan 9 tactical labels.
 */
function resolveDynamicFixtureAnalysis(baseFixture, psgcRank, liveOppPos, isBaselinePekan9) {
  if (isBaselinePekan9) {
    return {
      opponentPos: liveOppPos,
      classification: baseFixture.classification,
      isSixPointer: baseFixture.isSixPointer,
      noteKey: baseFixture.noteKey,
      dynamicNote: null
    };
  }

  const isHome = baseFixture.isHome;
  let classification = 'tight';
  if (liveOppPos <= 2 || (!isHome && liveOppPos <= 5)) {
    classification = 'tough';
  } else if ((isHome && liveOppPos >= 8) || liveOppPos >= 10) {
    classification = 'calculated_win';
  }

  const isSixPointer =
    Math.abs(liveOppPos - psgcRank) <= 3 && liveOppPos >= 6 && psgcRank >= 6;

  const oppShort = baseFixture.opponentShort || formatShortClubLabel(baseFixture.opponent);
  const dynamicNote = {
    id: isSixPointer
      ? `${isHome ? 'Kandang' : 'Tandang'} vs P${liveOppPos} ${oppShort} - Duel Langsung Zona Bertahan`
      : classification === 'calculated_win'
        ? `${isHome ? 'Kandang' : 'Tandang'} vs P${liveOppPos} ${oppShort} - Target Wajib 3 Poin`
        : classification === 'tough'
          ? `${isHome ? 'Menjamu' : 'Tandang ke'} P${liveOppPos} ${oppShort} - Laga Ujian Berat`
          : `${isHome ? 'Kandang' : 'Tandang'} vs P${liveOppPos} ${oppShort} - Peluang Curi Poin`,
    en: isSixPointer
      ? `${isHome ? 'Home' : 'Away'} vs P${liveOppPos} ${oppShort} - Direct Survival Zone Clash`
      : classification === 'calculated_win'
        ? `${isHome ? 'Home' : 'Away'} vs P${liveOppPos} ${oppShort} - Must-Win 3 Pts Target`
        : classification === 'tough'
          ? `${isHome ? 'Hosting' : 'Away at'} P${liveOppPos} ${oppShort} - Tough Challenge`
          : `${isHome ? 'Home' : 'Away'} vs P${liveOppPos} ${oppShort} - Competitive Points Chance`
  };

  return {
    opponentPos: liveOppPos,
    classification,
    isSixPointer,
    noteKey: baseFixture.noteKey,
    dynamicNote
  };
}

/**
 * Clear memoized Monte Carlo cache when official/dummy data changes.
 */
export function clearPsgcOddsCache() {
  cachedOddsResult = null;
  lastOddsCacheKey = null;
}

/**
 * Compute PSGC Ciamis Head-to-Head record and completed meetings against an opponent.
 */
function computePsgcHeadToHead(fixtures, opponentName) {
  const oppKey = normalizeClubKey(opponentName);
  const meetings = [];

  if (Array.isArray(fixtures)) {
    fixtures.forEach((week) => {
      if (!Array.isArray(week.pertandingan)) return;
      week.pertandingan.forEach((m) => {
        if (!isMatchFinished(m)) return;

        const isPsgcHome = /psgc/i.test(m.timHome || '');
        const isPsgcAway = /psgc/i.test(m.timAway || '');
        if (!isPsgcHome && !isPsgcAway) return;

        const otherClub = normalizeClubKey(isPsgcHome ? m.timAway : m.timHome);
        if (otherClub !== oppKey) return;

        const skorHome = Number(m.skorHome);
        const skorAway = Number(m.skorAway);
        const psgcGoals = isPsgcHome ? skorHome : skorAway;
        const oppGoals = isPsgcHome ? skorAway : skorHome;
        const outcome = psgcGoals > oppGoals ? 'W' : psgcGoals < oppGoals ? 'L' : 'D';

        meetings.push({
          pekan: week.pekan,
          tanggal: m.tanggal || week.tanggal || '',
          stadion: m.stadion || '',
          timHome: m.timHome,
          timAway: m.timAway,
          skorHome,
          skorAway,
          isPsgcHome,
          psgcGoals,
          oppGoals,
          outcome
        });
      });
    });
  }

  meetings.sort((a, b) => a.pekan - b.pekan);

  let wins = 0;
  let draws = 0;
  let losses = 0;
  let gf = 0;
  let ga = 0;

  meetings.forEach((m) => {
    if (m.outcome === 'W') wins++;
    else if (m.outcome === 'D') draws++;
    else losses++;
    gf += m.psgcGoals;
    ga += m.oppGoals;
  });

  return {
    played: meetings.length,
    wins,
    draws,
    losses,
    gf,
    ga,
    gd: gf - ga,
    meetings,
    lastMeeting: meetings.length > 0 ? meetings[meetings.length - 1] : null
  };
}

/**
 * Compute single-match outcome probabilities using Poisson simulation model.
 * Strictly decoupled, objective, and accounts for home advantage and rank differences.
 */
export function computeSingleMatchProbabilities(homeRank = 5, awayRank = 5, isPsgcHome = true) {
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  const RUNS = 1000;

  for (let i = 0; i < RUNS; i++) {
    const score = generateRealisticScore(homeRank, awayRank);
    if (score.home > score.away) homeWins++;
    else if (score.home < score.away) awayWins++;
    else draws++;
  }

  const homeWinPct = +(homeWins / RUNS * 100).toFixed(1);
  const drawPct = +(draws / RUNS * 100).toFixed(1);
  const awayWinPct = +(100.0 - homeWinPct - drawPct).toFixed(1);

  if (isPsgcHome) {
    return {
      psgcWin: homeWinPct,
      draw: drawPct,
      oppWin: awayWinPct
    };
  } else {
    return {
      psgcWin: awayWinPct,
      draw: drawPct,
      oppWin: homeWinPct
    };
  }
}

/**
 * Cache for Monte Carlo calculation to avoid repeated runs on tab switching
 */
let cachedOddsResult = null;
let lastOddsCacheKey = null;

/**
 * Calculate complete PSGC Ciamis Odds, Magic Numbers, and Fixtures Analysis
 * Pure function: strictly reads input standings & fixtures without touching simState.
 */
export function calculatePsgcOdds(customStandings = null, customFixtures = null) {
  const standings = customStandings || (state.standingsData && state.standingsData.klasemen) || [];
  const fixtures = customFixtures || state.fixturesData || [];

  // Generate cache key based on full standings & Grup A fixture scores
  const standingsKey = standings
    .map(t => `${t.posisi}:${t.klub}:${t.main}:${t.poin}:${t.gd}`)
    .join('|');
  const fixturesKey = Array.isArray(fixtures)
    ? fixtures
        .flatMap(w => (w.pertandingan || []).filter(m => !m.grup || m.grup === 'Grup A' || m.grup === 'A'))
        .map(m => `${m.pekan || ''}:${m.status || ''}:${m.skorHome ?? ''}-${m.skorAway ?? ''}`)
        .join(',')
    : '';
  const cacheKey = `${standingsKey}::${fixturesKey}`;
  if (cachedOddsResult && lastOddsCacheKey === cacheKey && !customStandings && !customFixtures) {
    return cachedOddsResult;
  }

  // Find PSGC Ciamis in official standings
  const psgc = standings.find(c => /psgc/i.test(c.klub)) || {
    posisi: 9,
    klub: 'PSGC Ciamis',
    main: 9,
    menang: 2,
    seri: 1,
    kalah: 6,
    gf: 8,
    ga: 15,
    gd: -7,
    poin: 7,
    catatanPenalti: 0
  };

  // Find key benchmark clubs dynamically
  const p8 = standings.find(c => c.posisi === 8) || standings[7] || standings.find(c => /adhyaksa/i.test(c.klub)) || { klub: 'Adhyaksa FC', poin: 8, main: 9 };
  const p10 = standings.find(c => c.posisi === 10) || standings[9] || standings.find(c => /persiku/i.test(c.klub)) || { klub: 'Persiku', poin: -1, main: 9 };
  const p2 = standings.find(c => c.posisi === 2) || standings[1] || { poin: 20, main: 9 };

  // Count remaining Putaran 2 & Putaran 3 matches dynamically from fixtures if available
  const r2PsgcMatches = [];
  const r3PsgcMatches = [];
  if (Array.isArray(fixtures)) {
    fixtures.forEach((w) => {
      if (!Array.isArray(w.pertandingan)) return;
      w.pertandingan.forEach((m) => {
        if (!/psgc/i.test(m.timHome || '') && !/psgc/i.test(m.timAway || '')) return;
        if (w.pekan >= 10 && w.pekan <= 18) r2PsgcMatches.push({ pekan: w.pekan, match: m });
        else if (w.pekan >= 19 && w.pekan <= 27) r3PsgcMatches.push({ pekan: w.pekan, match: m });
      });
    });
  }

  // Core metrics
  const currentRank = psgc.posisi || 9;
  const currentPoints = psgc.poin;
  const currentGd = psgc.gd;
  const matchesPlayed = psgc.main ?? 9;
  const totalSeasonMatches = 27;
  const matchesRemaining = Math.max(0, totalSeasonMatches - matchesPlayed);
  const round2MatchesRemaining = r2PsgcMatches.length > 0
    ? r2PsgcMatches.filter(item => !isMatchFinished(item.match)).length
    : Math.max(0, 18 - matchesPlayed);
  const round3MatchesRemaining = Math.max(0, matchesRemaining - round2MatchesRemaining);
  const maxPossiblePoints = currentPoints + (matchesRemaining * 3);

  // Deficits and Cushions
  const gapToSafeZone = p8.poin - currentPoints; // 8 - 7 = 1
  const leadOverDirectRelegation = currentPoints - p10.poin; // 7 - (-1) = 8
  const gapToPromotion = p2.poin - currentPoints; // 20 - 7 = 13

  // 1. Mathematical Magic Numbers
  // Magic Number to 100% eliminate direct relegation (P10)
  const p10Remaining = Math.max(0, totalSeasonMatches - (p10.main ?? 9));
  const p10MaxPoints = p10.poin + (p10Remaining * 3);
  const p10EliminationTarget = p10MaxPoints + 1; // 54 pts at baseline Pekan 9
  const p10PtsNeeded = Math.max(0, p10EliminationTarget - currentPoints);
  const p10WinsNeeded = Math.ceil(p10PtsNeeded / 3);

  // Benchmark Safe Zone target (Avoid Play-off, Rank 8 or higher)
  const safeZoneTargetPts = 28;
  const safeZonePtsNeeded = Math.max(0, safeZoneTargetPts - currentPoints);
  const safeZoneWinsNeeded = Math.ceil(safeZonePtsNeeded / 3);

  // Benchmark Promotion target (P2)
  const promoTargetPts = 53;
  const promoPtsNeeded = Math.max(0, promoTargetPts - currentPoints);
  const promoWinsNeeded = Math.ceil(promoPtsNeeded / 3);

  // 2. Unplayed Putaran 2 & Putaran 3 Matches for Monte Carlo
  const r2GrupAMatches = [];
  const r3GrupAAllMatches = [];
  const playedR3Weeks = new Set();
  if (Array.isArray(fixtures)) {
    fixtures.forEach((w) => {
      if (!Array.isArray(w.pertandingan)) return;
      const grupAMatches = w.pertandingan.filter(
        m => m.grup === 'Grup A' || m.grup === 'A' || (!m.grup && w.pekan >= 10)
      );
      if (w.pekan >= 10 && w.pekan <= 18) {
        grupAMatches.filter(m => !isMatchFinished(m)).forEach(m => r2GrupAMatches.push(m));
      } else if (w.pekan >= 19 && w.pekan <= 27) {
        grupAMatches.forEach((m) => {
          r3GrupAAllMatches.push({ pekan: w.pekan, match: m });
          if (isMatchFinished(m)) playedR3Weeks.add(w.pekan);
        });
      }
    });
  }
  const hasFullR3Fixtures = r3GrupAAllMatches.length >= 45;
  const remainingR3GrupAMatches = hasFullR3Fixtures
    ? r3GrupAAllMatches.filter(item => !isMatchFinished(item.match)).map(item => item.match)
    : [];
  const playedR3WeeksCount = playedR3Weeks.size;

  // 3. Monte Carlo Simulation (1,000 runs)
  let promoCount = 0;
  let survivalCount = 0;
  let playoffCount = 0;
  let directRelegCount = 0;
  const RUNS = 1000;

  if (standings.length >= 10) {
    for (let r = 0; r < RUNS; r++) {
      // Clone standings
      const teams = standings.map(t => ({
        klub: t.klub,
        poin: t.poin,
        gf: t.gf,
        ga: t.ga,
        gd: t.gd,
        catatanPenalti: t.catatanPenalti || 0,
        baselinePos: t.posisi
      }));

      const teamMap = {};
      teams.forEach((t) => {
        teamMap[t.klub] = t;
        teamMap[normalizeClubKey(t.klub)] = t;
      });

      // Simulate remaining Putaran 2 matches (Pekan 10-18)
      if (r2GrupAMatches.length > 0) {
        for (let i = 0; i < r2GrupAMatches.length; i++) {
          const m = r2GrupAMatches[i];
          const h = teamMap[m.timHome] || teamMap[normalizeClubKey(m.timHome)];
          const a = teamMap[m.timAway] || teamMap[normalizeClubKey(m.timAway)];
          if (!h || !a) continue;
          const score = generateRealisticScore(h.baselinePos, a.baselinePos);
          h.gf += score.home; h.ga += score.away; h.gd = h.gf - h.ga;
          a.gf += score.away; a.ga += score.home; a.gd = a.gf - a.ga;
          if (score.home > score.away) h.poin += 3;
          else if (score.home < score.away) a.poin += 3;
          else { h.poin += 1; a.poin += 1; }
        }
      }

      // Rank after Putaran 2
      teams.sort((a, b) => {
        const pA = a.poin + a.catatanPenalti;
        const pB = b.poin + b.catatanPenalti;
        if (pB !== pA) return pB - pA;
        if (b.gd !== a.gd) return b.gd - a.gd;
        return b.gf - a.gf;
      });

      teams.forEach((t, idx) => { t.r2Rank = idx + 1; });

      // Simulate remaining Putaran 3 matches (Pekan 19-27)
      if (hasFullR3Fixtures) {
        for (let j = 0; j < remainingR3GrupAMatches.length; j++) {
          const m = remainingR3GrupAMatches[j];
          const h = teamMap[m.timHome] || teamMap[normalizeClubKey(m.timHome)];
          const a = teamMap[m.timAway] || teamMap[normalizeClubKey(m.timAway)];
          if (!h || !a) continue;
          const score = generateRealisticScore(h.r2Rank, a.r2Rank);
          h.gf += score.home; h.ga += score.away; h.gd = h.gf - h.ga;
          a.gf += score.away; a.ga += score.home; a.gd = a.gf - a.ga;
          if (score.home > score.away) h.poin += 3;
          else if (score.home < score.away) a.poin += 3;
          else { h.poin += 1; a.poin += 1; }
        }
      } else {
        const persiraja = teams.find(t => /persiraja/i.test(t.klub));
        const persirajaRank = persiraja ? persiraja.r2Rank : 7;
        const { pairs } = getMatchPairs(true, persirajaRank);

        if (Array.isArray(pairs)) {
          const r3Fraction = Math.max(0, 9 - playedR3WeeksCount) / 9;
          const limit = Math.round(pairs.length * r3Fraction);
          for (let j = 0; j < limit; j++) {
            const p = pairs[j];
            const h = teams[p.homeRank - 1];
            const a = teams[p.awayRank - 1];
            if (!h || !a) continue;
            const score = generateRealisticScore(p.homeRank, p.awayRank);
            h.gf += score.home; h.ga += score.away; h.gd = h.gf - h.ga;
            a.gf += score.away; a.ga += score.home; a.gd = a.gf - a.ga;
            if (score.home > score.away) h.poin += 3;
            else if (score.home < score.away) a.poin += 3;
            else { h.poin += 1; a.poin += 1; }
          }
        }
      }

      // Final Rank after Pekan 27
      teams.sort((a, b) => {
        const pA = a.poin + a.catatanPenalti;
        const pB = b.poin + b.catatanPenalti;
        if (pB !== pA) return pB - pA;
        if (b.gd !== a.gd) return b.gd - a.gd;
        return b.gf - a.gf;
      });

      const psgcFinalRank = teams.findIndex(t => /psgc/i.test(t.klub)) + 1;
      if (psgcFinalRank <= 2) promoCount++;
      else if (psgcFinalRank <= 8) survivalCount++;
      else if (psgcFinalRank === 9) playoffCount++;
      else directRelegCount++;
    }
  } else {
    // Fallback baseline distribution
    promoCount = 1;
    survivalCount = 550;
    playoffCount = 410;
    directRelegCount = 39;
  }

  // Calculate percentages (rounded to 1 decimal place)
  const promoPct = +(promoCount / RUNS * 100).toFixed(1);
  const survivalPct = +(survivalCount / RUNS * 100).toFixed(1);
  const playoffPct = +(playoffCount / RUNS * 100).toFixed(1);
  // Ensure exact 100.0% sum
  const directRelegPct = +(100.0 - promoPct - survivalPct - playoffPct).toFixed(1);

  const isBaselinePekan9 = matchesPlayed === 9 && currentRank === 9 && r2PsgcMatches.every(item => !isMatchFinished(item.match));
  const p8Club = formatShortClubLabel(p8.klub || 'Adhyaksa FC');
  const p10Club = formatShortClubLabel(p10.klub || 'Persiku');

  // Build remaining Putaran 2 fixtures dynamically (filtering out finished FT matches)
  const remainingR2Fixtures = PSGC_PUTARAN_2_SCHEDULE.reduce((acc, base) => {
    const liveEntry = r2PsgcMatches.find(item => item.pekan === base.pekan);
    const liveMatch = liveEntry ? liveEntry.match : null;
    if (liveMatch && isMatchFinished(liveMatch)) {
      return acc;
    }

    const oppTeam = findTeamInStandings(standings, base.opponent);
    const liveOppPos = (oppTeam && oppTeam.posisi) || base.opponentPos;
    const oppLogo = (oppTeam && oppTeam.logo) || CLUB_LOGOS[base.opponent] || '';
    const analysis = resolveDynamicFixtureAnalysis(base, currentRank, liveOppPos, isBaselinePekan9);

    const homeRank = base.isHome ? currentRank : liveOppPos;
    const awayRank = base.isHome ? liveOppPos : currentRank;
    const matchProbabilities = computeSingleMatchProbabilities(homeRank, awayRank, base.isHome);
    const resolvedVenue = (liveMatch && liveMatch.stadion) || base.venue;
    const h2h = computePsgcHeadToHead(fixtures, base.opponent);

    const psgcStats = {
      gf: psgc.gf || 0,
      ga: psgc.ga || 0,
      main: psgc.main || 0,
      poin: psgc.poin || 0,
      avgGf: psgc.main ? (psgc.gf / psgc.main).toFixed(1) : '0.0',
      avgGa: psgc.main ? (psgc.ga / psgc.main).toFixed(1) : '0.0',
      ppg: psgc.main ? (psgc.poin / psgc.main).toFixed(2) : '0.00',
      form: getTeamFormHistory(standings, fixtures, 'PSGC Ciamis')
    };

    const oppStats = {
      gf: oppTeam ? (oppTeam.gf || 0) : 0,
      ga: oppTeam ? (oppTeam.ga || 0) : 0,
      main: oppTeam ? (oppTeam.main || 0) : 0,
      poin: oppTeam ? (oppTeam.poin || 0) : 0,
      avgGf: oppTeam && oppTeam.main ? (oppTeam.gf / oppTeam.main).toFixed(1) : '0.0',
      avgGa: oppTeam && oppTeam.main ? (oppTeam.ga / oppTeam.main).toFixed(1) : '0.0',
      ppg: oppTeam && oppTeam.main ? (oppTeam.poin / oppTeam.main).toFixed(2) : '0.00',
      form: getTeamFormHistory(standings, fixtures, base.opponent)
    };

    const outcomeScenarios = buildMatchOutcomeScenarios({
      psgcRank: currentRank,
      psgcPoints: currentPoints,
      psgcGd: currentGd,
      standings,
      oppRank: liveOppPos,
      oppShort: base.opponentShort || formatShortClubLabel(base.opponent),
      p8Club,
      p10Club,
      gapToSafeZone,
      leadOverDirectRelegation
    });
    const rivalsOutlook = acc.length === 0
      ? computeRivalsAboveOutlook(standings, fixtures, base.pekan, currentRank, currentPoints, base.opponent)
      : [];

    const tacticalPreview = {
      pekan: base.pekan,
      opponentKey: normalizeClubKey(base.opponent),
      isDynamic: true,
      tacticalNarrative: generateDynamicTacticalNarrative({
        pekan: base.pekan,
        isHome: base.isHome,
        venue: resolvedVenue,
        opponent: base.opponent,
        opponentShort: base.opponentShort || formatShortClubLabel(base.opponent),
        classification: analysis.classification,
        isSixPointer: analysis.isSixPointer,
        psgcRank: currentRank,
        psgcStats,
        oppRank: liveOppPos,
        oppStats,
        h2h,
        gapToSafeZone,
        leadOverDirectRelegation,
        p8Club,
        p10Club
      }),
      outcomeScenarios,
      rivalsOutlook
    };

    acc.push({
      ...base,
      tanggal: (liveMatch && liveMatch.tanggal) || base.tanggal,
      waktu: (liveMatch && liveMatch.waktu) || base.waktu,
      venue: resolvedVenue,
      opponentLogo: oppLogo,
      opponentPos: analysis.opponentPos,
      classification: analysis.classification,
      isSixPointer: analysis.isSixPointer,
      noteKey: analysis.noteKey,
      dynamicNote: analysis.dynamicNote,
      h2h,
      tacticalPreview,
      matchProbabilities,
      teamStats: {
        psgc: psgcStats,
        opp: oppStats
      }
    });
    return acc;
  }, []);

  // If Putaran 2 is complete and Putaran 3 fixtures exist, surface unplayed Putaran 3 matches
  const remainingR3Fixtures = remainingR2Fixtures.length === 0
    ? r3PsgcMatches
        .filter(item => !isMatchFinished(item.match))
        .sort((a, b) => a.pekan - b.pekan)
        .map(({ pekan, match: m }) => {
          const isHome = /psgc/i.test(m.timHome || '');
          const opponent = isHome ? m.timAway : m.timHome;
          const oppTeam = findTeamInStandings(standings, opponent);
          const liveOppPos = (oppTeam && oppTeam.posisi) || 5;
          const oppShort = formatShortClubLabel(opponent);
          const analysis = resolveDynamicFixtureAnalysis(
            { pekan, opponent, opponentShort: oppShort, isHome, opponentPos: liveOppPos },
            currentRank,
            liveOppPos,
            false
          );
          const homeRank = isHome ? currentRank : liveOppPos;
          const awayRank = isHome ? liveOppPos : currentRank;
          const matchProbabilities = computeSingleMatchProbabilities(homeRank, awayRank, isHome);
          const resolvedVenue = m.stadion || (isHome ? 'Stadion Galuh Ciamis' : 'Stadion Tandang');
          const h2h = computePsgcHeadToHead(fixtures, opponent);

          const psgcStats = {
            gf: psgc.gf || 0,
            ga: psgc.ga || 0,
            main: psgc.main || 0,
            poin: psgc.poin || 0,
            avgGf: psgc.main ? (psgc.gf / psgc.main).toFixed(1) : '0.0',
            avgGa: psgc.main ? (psgc.ga / psgc.main).toFixed(1) : '0.0',
            ppg: psgc.main ? (psgc.poin / psgc.main).toFixed(2) : '0.00',
            form: getTeamFormHistory(standings, fixtures, 'PSGC Ciamis')
          };

          const oppStats = {
            gf: oppTeam ? (oppTeam.gf || 0) : 0,
            ga: oppTeam ? (oppTeam.ga || 0) : 0,
            main: oppTeam ? (oppTeam.main || 0) : 0,
            poin: oppTeam ? (oppTeam.poin || 0) : 0,
            avgGf: oppTeam && oppTeam.main ? (oppTeam.gf / oppTeam.main).toFixed(1) : '0.0',
            avgGa: oppTeam && oppTeam.main ? (oppTeam.ga / oppTeam.main).toFixed(1) : '0.0',
            ppg: oppTeam && oppTeam.main ? (oppTeam.poin / oppTeam.main).toFixed(2) : '0.00',
            form: getTeamFormHistory(standings, fixtures, opponent)
          };

          const outcomeScenarios = buildMatchOutcomeScenarios({
            psgcRank: currentRank,
            psgcPoints: currentPoints,
            psgcGd: currentGd,
            standings,
            oppRank: liveOppPos,
            oppShort,
            p8Club,
            p10Club,
            gapToSafeZone,
            leadOverDirectRelegation
          });
          const rivalsOutlook = computeRivalsAboveOutlook(standings, fixtures, pekan, currentRank, currentPoints, opponent);

          const tacticalPreview = {
            pekan,
            opponentKey: normalizeClubKey(opponent),
            isDynamic: true,
            tacticalNarrative: generateDynamicTacticalNarrative({
              pekan,
              isHome,
              venue: resolvedVenue,
              opponent,
              opponentShort: oppShort,
              classification: analysis.classification,
              isSixPointer: analysis.isSixPointer,
              psgcRank: currentRank,
              psgcStats,
              oppRank: liveOppPos,
              oppStats,
              h2h,
              gapToSafeZone,
              leadOverDirectRelegation,
              p8Club,
              p10Club
            }),
            outcomeScenarios,
            rivalsOutlook
          };

          return {
            pekan,
            tanggal: m.tanggal || '',
            waktu: m.waktu || '15:30',
            opponent,
            opponentShort: oppShort,
            opponentPos: liveOppPos,
            opponentLogo: (oppTeam && oppTeam.logo) || (isHome ? m.logoAway : m.logoHome) || CLUB_LOGOS[opponent] || '',
            isHome,
            venue: resolvedVenue,
            classification: analysis.classification,
            isSixPointer: analysis.isSixPointer,
            noteKey: null,
            dynamicNote: analysis.dynamicNote,
            h2h,
            tacticalPreview,
            matchProbabilities,
            teamStats: {
              psgc: psgcStats,
              opp: oppStats
            }
          };
        })
    : [];

  const activeRemainingFixtures = remainingR2Fixtures.length > 0 ? remainingR2Fixtures : remainingR3Fixtures;
  const psgcLogo = (psgc && psgc.logo) || CLUB_LOGOS['PSGC Ciamis'] || '';

  const result = {
    hero: {
      currentRank,
      currentPoints,
      currentGd,
      matchesPlayed,
      matchesRemaining,
      round2MatchesRemaining,
      round3MatchesRemaining,
      maxPossiblePoints,
      gapToSafeZone,
      leadOverDirectRelegation,
      p8Club,
      p10Club,
      psgcLogo,
      record: {
        w: psgc.menang ?? 2,
        d: psgc.seri ?? 1,
        l: psgc.kalah ?? 6
      }
    },
    probabilities: {
      promotion: promoPct,
      survival: survivalPct,
      playoff: playoffPct,
      directRelegation: directRelegPct,
      runs: RUNS
    },
    magicNumbers: {
      directSafety: {
        targetPoints: p10EliminationTarget,
        ptsNeeded: p10PtsNeeded,
        winsNeeded: p10WinsNeeded,
        cushion: leadOverDirectRelegation,
        p10Club,
        statusKey: 'psgc_status_critical'
      },
      fullSafety: {
        targetPoints: safeZoneTargetPts,
        ptsNeeded: safeZonePtsNeeded,
        winsNeeded: safeZoneWinsNeeded,
        benchmark: 'Safe zone target ~28 pts',
        statusKey: 'psgc_status_active_chase'
      },
      promotion: {
        targetPoints: promoTargetPts,
        ptsNeeded: promoPtsNeeded,
        winsNeeded: promoWinsNeeded,
        benchmark: 'Promotion target ~53 pts',
        statusKey: 'psgc_status_longshot'
      }
    },
    fixtures: activeRemainingFixtures
  };

  if (!customStandings && !customFixtures) {
    cachedOddsResult = result;
    lastOddsCacheKey = cacheKey;
  }

  return result;
}

/**
 * Format match date concisely for tight mobile headers while preserving locale.
 */
function formatCompactMatchDate(dateStr, lang) {
  const formatted = formatMatchDate(dateStr, lang);
  if (!formatted) return '';

  const shortMap = lang === 'en'
    ? {
        Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu',
        Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun',
        January: 'Jan', February: 'Feb', March: 'Mar', April: 'Apr',
        May: 'May', June: 'Jun', July: 'Jul', August: 'Aug',
        September: 'Sep', October: 'Oct', November: 'Nov', December: 'Dec'
      }
    : {
        Senin: 'Sen', Selasa: 'Sel', Rabu: 'Rab', Kamis: 'Kam',
        Jumat: 'Jum', Sabtu: 'Sab', Minggu: 'Min',
        Januari: 'Jan', Februari: 'Feb', Maret: 'Mar', April: 'Apr',
        Mei: 'Mei', Juni: 'Jun', Juli: 'Jul', Agustus: 'Agu',
        September: 'Sep', Oktober: 'Okt', November: 'Nov', Desember: 'Des'
      };

  return formatted.replace(
    /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu|Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\b/g,
    (m) => shortMap[m] || m
  );
}

/**
 * Build flat monochrome Head-to-Head HTML for a fixture card footer.
 */
function buildH2hContentHtml(h2h, lang) {
  if (!h2h || h2h.played === 0) {
    return {
      badgeHtml: `<span class="psgc-badge psgc-badge-h2h">${t('psgc_h2h_none', {}, lang)}</span>`,
      meetingsHtml: ''
    };
  }

  const recordText = t('psgc_h2h_record', {
    w: h2h.wins,
    d: h2h.draws,
    l: h2h.losses
  }, lang);

  const meetingsMarkup = h2h.meetings.map((m) => {
    const mwText = t('psgc_h2h_mw', { pekan: m.pekan }, lang);
    const venueText = m.isPsgcHome
      ? t('psgc_h2h_home_short', {}, lang)
      : t('psgc_h2h_away_short', {}, lang);

    return `
      <div class="psgc-h2h-meeting-item">
        <span class="psgc-badge psgc-h2h-meta">${mwText} &bull; ${venueText}</span>
        <span class="psgc-h2h-scoreline">
          <span class="psgc-h2h-team home">${m.timHome}</span>
          <strong class="psgc-h2h-score">${m.skorHome} - ${m.skorAway}</strong>
          <span class="psgc-h2h-team away">${m.timAway}</span>
        </span>
      </div>
    `;
  }).join('');

  return {
    badgeHtml: `<span class="psgc-badge psgc-badge-h2h">${recordText}</span>`,
    meetingsHtml: `<div class="psgc-h2h-meetings">${meetingsMarkup}</div>`
  };
}

/**
 * Render a compact fixture card for subsequent Putaran 2 matches.
 */
export function renderCompactFixtureCard(f, hero, lang, extraClass = '') {
  let classBadge = '';
  if (f.classification === 'calculated_win') {
    classBadge = `<span class="psgc-badge psgc-badge-win">${t('psgc_class_calculated_win', {}, lang)}</span>`;
  } else if (f.classification === 'tight') {
    classBadge = `<span class="psgc-badge psgc-badge-tight">${t('psgc_class_tight', {}, lang)}</span>`;
  } else {
    classBadge = `<span class="psgc-badge psgc-badge-tough">${t('psgc_class_tough', {}, lang)}</span>`;
  }

  const sixPointerBadge = f.isSixPointer
    ? `<span class="psgc-badge psgc-badge-sixpointer">${t('psgc_badge_six_pointer', {}, lang)}</span>`
    : '';

  const isHome = f.isHome;
  const homeName = isHome ? 'PSGC Ciamis' : f.opponent;
  const awayName = isHome ? f.opponent : 'PSGC Ciamis';
  const psgcLogo = hero.psgcLogo || CLUB_LOGOS['PSGC Ciamis'] || '';
  const oppLogo = f.opponentLogo || CLUB_LOGOS[f.opponent] || '';
  const homeLogo = isHome ? psgcLogo : oppLogo;
  const awayLogo = isHome ? oppLogo : psgcLogo;

  const homeRank = isHome ? hero.currentRank : f.opponentPos;
  const awayRank = isHome ? f.opponentPos : hero.currentRank;

  const formattedDate = formatMatchDate(f.tanggal, lang);
  const shortDate = formatCompactMatchDate(f.tanggal, lang);
  const timeStr = f.waktu ? `${f.waktu} WIB` : '15:30 WIB';
  const isEn = lang === 'en';
  const mwLabel = isEn ? `Matchweek ${f.pekan}` : `Pekan ${f.pekan}`;

  const venueTypeLabel = isHome ? t('psgc_h2h_home_short', {}, lang) : t('psgc_h2h_away_short', {}, lang);
  const noteText = f.dynamicNote
    ? (isEn ? f.dynamicNote.en : f.dynamicNote.id)
    : t(f.noteKey, {}, lang);
  const stadiumName = `${f.venue.toUpperCase()} &bull; ${venueTypeLabel.toUpperCase()}`;
  const h2hData = buildH2hContentHtml(f.h2h, lang);

  return `
    <div class="match-card-row psgc-fixture-card psgc-compact-card${extraClass ? ' ' + extraClass : ''}" data-pekan="${f.pekan}">
      <div class="match-ko-time">
        <span class="psgc-mw-pill">${mwLabel}</span>
        <span class="psgc-ko-date">
          <span class="psgc-date-full">${formattedDate}</span>
          <span class="psgc-date-short">${shortDate}</span>
          <span class="psgc-ko-dot">&bull;</span>
          <span class="psgc-ko-clock">${timeStr}</span>
        </span>
      </div>

      <div class="match-teams-score-line">
        <!-- Home Team -->
        <div class="team-side home">
          <div class="psgc-team-info">
            <span class="match-team-name">${homeName}</span>
            <span class="psgc-opp-rank">P${homeRank}</span>
          </div>
          <img src="${homeLogo}" alt="${homeName}" class="match-team-logo" loading="lazy" onerror="this.style.opacity='0.2'">
        </div>

        <!-- Score Center: VS -->
        <div class="match-score-center">
          <span class="match-vs-label">VS</span>
        </div>

        <!-- Away Team -->
        <div class="team-side away">
          <img src="${awayLogo}" alt="${awayName}" class="match-team-logo" loading="lazy" onerror="this.style.opacity='0.2'">
          <div class="psgc-team-info">
            <span class="match-team-name">${awayName}</span>
            <span class="psgc-opp-rank">P${awayRank}</span>
          </div>
        </div>
      </div>

      <div class="match-stadium-name">${stadiumName}</div>

      <!-- Tactical Analytics Footer: Klasifikasi Laga, Head to Head & Catatan Strategis -->
      <div class="psgc-match-tactical-footer">
        <div class="psgc-tactical-row psgc-class-row">
          <span class="psgc-tactical-heading">${t('psgc_th_class', {}, lang)}</span>
          <div class="psgc-badges-wrap">
            ${classBadge}
            ${sixPointerBadge}
          </div>
        </div>
        <div class="psgc-tactical-row psgc-h2h-row">
          <div class="psgc-h2h-header">
            <span class="psgc-tactical-heading">${t('psgc_th_h2h', {}, lang)}</span>
            ${h2hData.badgeHtml}
          </div>
          ${h2hData.meetingsHtml}
        </div>
        <div class="psgc-tactical-row psgc-notes-row">
          <span class="psgc-tactical-heading">${t('psgc_th_notes', {}, lang)}</span>
          <span class="psgc-tactical-notes-text">${noteText}</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Render the 3-column Win / Draw / Loss Standings Impact Scenarios block.
 */
function renderOutcomeScenariosHtml(scenarios, lang) {
  if (!scenarios || !scenarios.win || !scenarios.draw || !scenarios.loss) return '';
  const isEn = lang === 'en';
  const ptsUnit = t('psgc_feat_pts_short', {}, lang);

  const items = [
    { key: 'win', label: t('psgc_feat_scenario_win', {}, lang), data: scenarios.win },
    { key: 'draw', label: t('psgc_feat_scenario_draw', {}, lang), data: scenarios.draw },
    { key: 'loss', label: t('psgc_feat_scenario_loss', {}, lang), data: scenarios.loss }
  ];

  const cardsHtml = items.map(({ key, label, data }) => `
    <div class="psgc-scenario-card psgc-scenario-${key}">
      <div class="psgc-scenario-head">
        <span class="psgc-scenario-pill ${key}">${label}</span>
        <span class="psgc-scenario-pts">${data.pts} ${ptsUnit} <span>(${data.delta})</span></span>
      </div>
      <p class="psgc-scenario-desc">${isEn ? data.en : data.id}</p>
    </div>
  `).join('');

  return `
    <div class="psgc-feat-subblock psgc-scenarios-section">
      <div class="psgc-feat-subblock-title">${t('psgc_feat_scenarios_heading', {}, lang)}</div>
      <div class="psgc-scenarios-grid">
        ${cardsHtml}
      </div>
    </div>
  `;
}

/**
 * Render the Rivals Above PSGC Watch block showing their match on the same matchweek
 * and Poisson probability outlook (or completed FT score).
 */
function renderRivalsOutlookHtml(rivals, pekan, psgcRank, lang) {
  if (!Array.isArray(rivals) || rivals.length === 0) return '';
  const isEn = lang === 'en';
  const ptsUnit = t('psgc_feat_pts_short', {}, lang);
  const headingBase = psgcRank === 1
    ? t('psgc_feat_rivals_below_heading', {}, lang)
    : t('psgc_feat_rivals_heading', {}, lang);
  const mwTag = isEn ? `Matchweek ${pekan}` : `Pekan ${pekan}`;

  const cardsHtml = rivals.map((r) => {
    const matchupText = isEn ? r.matchup.en : r.matchup.id;
    const outlookText = isEn ? r.outlook.en : r.outlook.id;

    let probsHtml = '';
    if (r.probs) {
      const lblWin = isEn ? 'Win' : 'Menang';
      const lblDraw = isEn ? 'Draw' : 'Seri';
      const lblLoss = isEn ? 'Loss' : 'Kalah';
      probsHtml = `
        <div class="psgc-rival-probs-row">
          <span class="psgc-rival-prob-chip">${lblWin} <strong>${r.probs.win}%</strong></span>
          <span class="psgc-rival-prob-chip">${lblDraw} <strong>${r.probs.draw}%</strong></span>
          <span class="psgc-rival-prob-chip">${lblLoss} <strong>${r.probs.loss}%</strong></span>
        </div>
        <div class="psgc-rival-mini-bar-track">
          <div class="psgc-rival-mini-seg win" style="width: ${r.probs.win}%"></div>
          <div class="psgc-rival-mini-seg draw" style="width: ${r.probs.draw}%"></div>
          <div class="psgc-rival-mini-seg loss" style="width: ${r.probs.loss}%"></div>
        </div>
      `;
    } else if (r.isFinished && r.finishedScore) {
      probsHtml = `
        <div class="psgc-rival-probs-row">
          <span class="psgc-rival-prob-chip">FT <strong>${r.finishedScore}</strong></span>
        </div>
      `;
    }

    return `
      <div class="psgc-rival-watch-card">
        <div class="psgc-rival-top-row">
          <span class="psgc-rival-tag">P${r.rivalPos} ${r.rivalShort.toUpperCase()} <span class="psgc-rival-pts">(${r.rivalPts} ${ptsUnit})</span></span>
          <span class="psgc-rival-matchup">${matchupText}</span>
        </div>
        ${probsHtml}
        <p class="psgc-rival-outlook-text">${outlookText}</p>
      </div>
    `;
  }).join('');

  return `
    <div class="psgc-feat-subblock psgc-rivals-section">
      <div class="psgc-feat-subblock-title">${headingBase} (${mwTag})</div>
      <div class="psgc-rivals-watch-grid ${rivals.length === 1 ? 'single-col' : ''}">
        ${cardsHtml}
      </div>
    </div>
  `;
}

/**
 * Render the full-fidelity Featured Matchday Preview Hero Card for the next upcoming match.
 * Includes: Score Center, Factual Match Preview, Win/Draw/Loss Scenarios, Rivals Above Watch,
 * Stat Comparison & Form, and Single-Match Outcome Probability Distribution.
 */
export function renderFeaturedMatchPreviewHtml(f, hero, lang) {
  const isEn = lang === 'en';
  const isHome = f.isHome;
  const homeName = isHome ? 'PSGC Ciamis' : f.opponent;
  const awayName = isHome ? f.opponent : 'PSGC Ciamis';
  const psgcLogo = hero.psgcLogo || CLUB_LOGOS['PSGC Ciamis'] || '';
  const oppLogo = f.opponentLogo || CLUB_LOGOS[f.opponent] || '';
  const homeLogo = isHome ? psgcLogo : oppLogo;
  const awayLogo = isHome ? oppLogo : psgcLogo;

  const homeRank = isHome ? hero.currentRank : f.opponentPos;
  const awayRank = isHome ? f.opponentPos : hero.currentRank;

  const formattedDate = formatMatchDate(f.tanggal, lang);
  const shortDate = formatCompactMatchDate(f.tanggal, lang);
  const timeStr = f.waktu ? `${f.waktu} WIB` : '15:30 WIB';
  const mwLabel = isEn ? `Matchweek ${f.pekan}` : `Pekan ${f.pekan}`;
  const venueTypeLabel = isHome ? t('psgc_h2h_home_short', {}, lang) : t('psgc_h2h_away_short', {}, lang);
  const stadiumName = `${f.venue.toUpperCase()} &bull; ${venueTypeLabel.toUpperCase()}`;

  // Match difficulty & six-pointer badges
  let classBadge = '';
  if (f.classification === 'calculated_win') {
    classBadge = `<span class="psgc-badge psgc-badge-win">${t('psgc_class_calculated_win', {}, lang)}</span>`;
  } else if (f.classification === 'tight') {
    classBadge = `<span class="psgc-badge psgc-badge-tight">${t('psgc_class_tight', {}, lang)}</span>`;
  } else {
    classBadge = `<span class="psgc-badge psgc-badge-tough">${t('psgc_class_tough', {}, lang)}</span>`;
  }

  const sixPointerBadge = f.isSixPointer
    ? `<span class="psgc-badge psgc-badge-sixpointer">${t('psgc_badge_six_pointer', {}, lang)}</span>`
    : '';

  // Tactical Narrative
  const narrative = f.tacticalPreview
    ? (isEn ? f.tacticalPreview.tacticalNarrative.en : f.tacticalPreview.tacticalNarrative.id)
    : (f.dynamicNote ? (isEn ? f.dynamicNote.en : f.dynamicNote.id) : t(f.noteKey, {}, lang));

  // Form Badges renderer (aligned with Standings table format & style)
  const renderFormBadges = (formArr) => {
    if (!Array.isArray(formArr) || formArr.length === 0) {
      return '<span style="color: var(--text-dim); font-size: 12px;">-</span>';
    }
    const last5 = formArr.slice(-5);
    return last5.map((m, mIdx) => {
      const isLatest = mIdx === last5.length - 1;
      const res = typeof m === 'object' && m.result ? m.result : String(m).toUpperCase();
      const resClass = res.toLowerCase();
      const title = typeof m === 'object' && m.pekan
        ? (isEn ? `Matchweek ${m.pekan}: vs ${m.opponent || ''} (${m.score || ''})` : `Pekan ${m.pekan}: vs ${m.opponent || ''} (${m.score || ''})`)
        : (isEn ? `Result: ${res}` : `Hasil: ${res}`);
      return `
        <span class="form-circle ${resClass} ${isLatest ? 'latest' : ''}" title="${title.trim()}">
          ${res}
        </span>
      `;
    }).join('');
  };

  const psgcStats = f.teamStats ? f.teamStats.psgc : null;
  const oppStats = f.teamStats ? f.teamStats.opp : null;
  const oppLabel = f.opponentShort || formatShortClubLabel(f.opponent);
  const psgcFormHtml = renderFormBadges(psgcStats ? psgcStats.form : []);
  const oppFormHtml = renderFormBadges(oppStats ? oppStats.form : []);

  const renderDualMetricBar = (valA, valB) => {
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

  // H2H Data
  const h2hData = buildH2hContentHtml(f.h2h, lang);
  const probs = f.matchProbabilities || computeSingleMatchProbabilities(homeRank, awayRank, isHome);

  return `
    <div class="match-card-row psgc-fixture-card psgc-featured-preview-card" data-pekan="${f.pekan}">
      <!-- Header Bar: LAGA BERIKUTNYA + Kickoff + Stadium -->
      <div class="match-ko-time psgc-feat-ko-bar">
        <div class="psgc-feat-header-left">
          <span class="psgc-feat-badge">${t('psgc_feat_badge', {}, lang)}</span>
          <span class="psgc-mw-pill">${mwLabel}</span>
        </div>
        <div class="psgc-ko-date">
          <span class="psgc-date-full">${formattedDate}</span>
          <span class="psgc-date-short">${shortDate}</span>
          <span class="psgc-ko-dot">&bull;</span>
          <span class="psgc-ko-clock">${timeStr}</span>
        </div>
      </div>

      <!-- Score Center: Tim Kandang vs Tandang + Logo + Posisi + VS -->
      <div class="match-teams-score-line psgc-feat-teams-hero">
        <!-- Home Team -->
        <div class="team-side home ${isHome ? 'psgc-team-highlight' : ''}">
          <div class="psgc-team-info">
            <span class="match-team-name">${homeName}</span>
            <span class="psgc-opp-rank">P${homeRank}</span>
          </div>
          <img src="${homeLogo}" alt="${homeName}" class="match-team-logo" loading="lazy" onerror="this.style.opacity='0.2'">
        </div>

        <!-- Score Center: VS -->
        <div class="match-score-center">
          <span class="match-vs-label">VS</span>
        </div>

        <!-- Away Team -->
        <div class="team-side away ${!isHome ? 'psgc-team-highlight' : ''}">
          <img src="${awayLogo}" alt="${awayName}" class="match-team-logo" loading="lazy" onerror="this.style.opacity='0.2'">
          <div class="psgc-team-info">
            <span class="match-team-name">${awayName}</span>
            <span class="psgc-opp-rank">P${awayRank}</span>
          </div>
        </div>
      </div>

      <div class="match-stadium-name psgc-feat-stadium">${stadiumName}</div>

      <!-- Badges: Klasifikasi Laga + Six-Pointer -->
      <div class="psgc-feat-badges-row">
        ${classBadge}
        ${sixPointerBadge}
      </div>

      <!-- Tactical Analytics Wrapper -->
      <div class="psgc-match-tactical-footer psgc-feat-content-wrapper">
        <!-- Blok 1: Gambaran Pertandingan, Skenario Hasil & Pantauan Pesaing -->
        <div class="psgc-feat-block psgc-feat-tactical">
          <div class="psgc-feat-block-title">${t('psgc_feat_tactical_heading', {}, lang)}</div>
          <p class="psgc-feat-narrative-text">${narrative}</p>
          ${renderOutcomeScenariosHtml(f.tacticalPreview && f.tacticalPreview.outcomeScenarios, lang)}
          ${renderRivalsOutlookHtml(f.tacticalPreview && f.tacticalPreview.rivalsOutlook, f.pekan, hero.currentRank, lang)}
        </div>

        <!-- Blok 2: Komparasi Statistik & Form 5 Laga -->
        <div class="psgc-feat-block psgc-feat-stats">
          <div class="psgc-feat-block-title">${t('psgc_feat_stat_heading', {}, lang)}</div>
          <div class="psgc-stat-comparison-grid">
            <!-- Sub-Card A: Form 5 Laga -->
            <div class="psgc-stat-comp-card">
              <div class="psgc-stat-comp-header">${t('psgc_feat_form_label', {}, lang)}</div>
              <div class="psgc-stat-comp-body">
                <div class="psgc-form-row">
                  <span class="psgc-form-team-label">PSGC</span>
                  <div class="form-badges-wrap">${psgcFormHtml}</div>
                </div>
                <div class="psgc-form-row">
                  <span class="psgc-form-team-label">${oppLabel}</span>
                  <div class="form-badges-wrap">${oppFormHtml}</div>
                </div>
              </div>
            </div>

            <!-- Sub-Card B: Rata-rata Gol & Poin -->
            <div class="psgc-stat-comp-card">
              <div class="psgc-stat-comp-header">${t('psgc_feat_season_stats', {}, lang)}</div>
              <div class="psgc-stat-comp-body psgc-stat-metrics-body">
                <div class="psgc-metric-comp-item">
                  <div class="psgc-metric-comp-row">
                    <span class="psgc-metric-comp-label">${t('psgc_feat_stat_gf', {}, lang)}</span>
                    <span class="psgc-metric-comp-vals">
                      <strong>${psgcStats ? psgcStats.avgGf : '-'}</strong> vs <strong>${oppStats ? oppStats.avgGf : '-'}</strong>
                    </span>
                  </div>
                  ${renderDualMetricBar(psgcStats ? psgcStats.avgGf : 0, oppStats ? oppStats.avgGf : 0)}
                </div>
                <div class="psgc-metric-comp-item">
                  <div class="psgc-metric-comp-row">
                    <span class="psgc-metric-comp-label">${t('psgc_feat_stat_ga', {}, lang)}</span>
                    <span class="psgc-metric-comp-vals">
                      <strong>${psgcStats ? psgcStats.avgGa : '-'}</strong> vs <strong>${oppStats ? oppStats.avgGa : '-'}</strong>
                    </span>
                  </div>
                  ${renderDualMetricBar(psgcStats ? psgcStats.avgGa : 0, oppStats ? oppStats.avgGa : 0)}
                </div>
                <div class="psgc-metric-comp-item">
                  <div class="psgc-metric-comp-row">
                    <span class="psgc-metric-comp-label">${t('psgc_feat_stat_ppg', {}, lang)}</span>
                    <span class="psgc-metric-comp-vals">
                      <strong>${psgcStats ? psgcStats.ppg : '-'}</strong> vs <strong>${oppStats ? oppStats.ppg : '-'}</strong>
                    </span>
                  </div>
                  ${renderDualMetricBar(psgcStats ? psgcStats.ppg : 0, oppStats ? oppStats.ppg : 0)}
                </div>
              </div>
            </div>

            <!-- Sub-Card C: Rekor Pertemuan Putaran 1 -->
            <div class="psgc-stat-comp-card psgc-h2h-row">
              <div class="psgc-stat-comp-header psgc-h2h-header">
                <span class="psgc-tactical-heading">${t('psgc_feat_h2h_label', {}, lang)}</span>
                ${h2hData.badgeHtml}
              </div>
              <div class="psgc-stat-comp-body">
                ${h2hData.meetingsHtml || `<div class="psgc-feat-empty-h2h">${t('psgc_feat_no_h2h', {}, lang)}</div>`}
              </div>
            </div>
          </div>
        </div>

        <!-- Blok 4: Estimasi Probabilitas Pertandingan -->
        <div class="psgc-feat-block psgc-feat-prob">
          <div class="psgc-feat-block-title">${t('psgc_feat_prob_heading', {}, lang)}</div>
          <div class="psgc-prob-bar-track">
            <div class="psgc-prob-segment psgc-prob-seg-win" style="width: ${probs.psgcWin}%">
              <span>${probs.psgcWin}%</span>
            </div>
            <div class="psgc-prob-segment psgc-prob-seg-draw" style="width: ${probs.draw}%">
              <span>${probs.draw}%</span>
            </div>
            <div class="psgc-prob-segment psgc-prob-seg-loss" style="width: ${probs.oppWin}%">
              <span>${probs.oppWin}%</span>
            </div>
          </div>
          <div class="psgc-prob-cards-row">
            <div class="psgc-prob-mini-box win">
              <div class="psgc-prob-mini-label">${t('psgc_feat_prob_win', {}, lang)}</div>
              <div class="psgc-prob-mini-val">${probs.psgcWin}%</div>
            </div>
            <div class="psgc-prob-mini-box draw">
              <div class="psgc-prob-mini-label">${t('psgc_feat_prob_draw', {}, lang)}</div>
              <div class="psgc-prob-mini-val">${probs.draw}%</div>
            </div>
            <div class="psgc-prob-mini-box loss">
              <div class="psgc-prob-mini-label">${t('psgc_feat_prob_loss', {}, lang)} (${oppLabel})</div>
              <div class="psgc-prob-mini-val">${probs.oppWin}%</div>
            </div>
          </div>
          <div class="psgc-prob-footnote">${t('psgc_feat_prob_subtext', {}, lang)}</div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Render the 4 Sections into #standings-panel-psgc
 * Strictly follows Flat Dark Monochrome athletic design system.
 */
export function renderPsgcOddsPanel() {
  const container = document.getElementById('standings-panel-psgc');
  if (!container) return;

  const lang = getLanguage();
  const odds = calculatePsgcOdds();
  const { hero, probabilities, magicNumbers, fixtures } = odds;

  const isEn = lang === 'en';

  const maxPtsSubtext = isEn
    ? `From ${hero.matchesRemaining} remaining ${hero.matchesRemaining === 1 ? 'match' : 'matches'}`
    : `Dari ${hero.matchesRemaining} laga tersisa`;
  const safeGapPts = Math.abs(hero.gapToSafeZone);
  const safeGapValue = hero.gapToSafeZone > 0
    ? `-${safeGapPts}`
    : hero.gapToSafeZone < 0
      ? `+${safeGapPts}`
      : '0';
  const safeGapSubtext = hero.gapToSafeZone > 0
    ? (isEn && safeGapPts === 1
        ? `1 Point behind ${hero.p8Club}`
        : t('psgc_gap_behind_club', { pts: safeGapPts, club: hero.p8Club }, lang))
    : hero.gapToSafeZone === 0
      ? (isEn ? 'Level on points with Safe Zone (P8)' : 'Poin sama dengan Zona Aman (P8)')
      : (isEn ? `+${safeGapPts} ${safeGapPts === 1 ? 'Point' : 'Points'} inside Safe Zone` : `+${safeGapPts} Poin di Zona Aman`);

  const relegGapAbs = Math.abs(hero.leadOverDirectRelegation);
  const relegGapValue = hero.leadOverDirectRelegation >= 0
    ? `+${relegGapAbs}`
    : `-${relegGapAbs}`;
  const relegGapSubtext = hero.leadOverDirectRelegation >= 0
    ? t('psgc_gap_ahead_club', { pts: hero.leadOverDirectRelegation, club: hero.p10Club }, lang)
    : (isEn ? `${relegGapAbs} Pts inside direct relegation` : `${relegGapAbs} Poin di zona degradasi langsung`);

  // Section 1 HTML: Hero Status & Position Map
  const section1Html = `
    <div class="psgc-card">
      <div class="psgc-card-header">
        <h3 class="psgc-card-title">${t('psgc_hero_title', {}, lang)}</h3>
        <p class="psgc-card-subtitle">${t('psgc_hero_subtitle', {}, lang)}</p>
      </div>
      <div class="psgc-hero-grid">
        <div class="psgc-stat-box">
          <div class="psgc-stat-label">${t('psgc_stat_current_rank', {}, lang)}</div>
          <div class="psgc-stat-value">P${hero.currentRank}</div>
          <div class="psgc-stat-subtext">${t('psgc_record', { w: hero.record.w, d: hero.record.d, l: hero.record.l }, lang)}</div>
        </div>
        <div class="psgc-stat-box">
          <div class="psgc-stat-label">${t('psgc_stat_current_pts', {}, lang)}</div>
          <div class="psgc-stat-value">${hero.currentPoints}</div>
          <div class="psgc-stat-subtext">${t('psgc_stat_gd', {}, lang)}: ${hero.currentGd > 0 ? '+' : ''}${hero.currentGd}</div>
        </div>
        <div class="psgc-stat-box">
          <div class="psgc-stat-label">${t('psgc_stat_matches_left', {}, lang)}</div>
          <div class="psgc-stat-value">${hero.matchesRemaining}</div>
          <div class="psgc-stat-subtext">${t('psgc_matches_breakdown', { r2: hero.round2MatchesRemaining, r3: hero.round3MatchesRemaining }, lang)}</div>
        </div>
        <div class="psgc-stat-box">
          <div class="psgc-stat-label">${t('psgc_stat_max_pts', {}, lang)}</div>
          <div class="psgc-stat-value">${hero.maxPossiblePoints}</div>
          <div class="psgc-stat-subtext">${maxPtsSubtext}</div>
        </div>
        <div class="psgc-stat-box">
          <div class="psgc-stat-label">${t('psgc_stat_gap_safe', {}, lang)}</div>
          <div class="psgc-stat-value">${safeGapValue} ${isEn ? 'Pts' : 'Poin'}</div>
          <div class="psgc-stat-subtext">${safeGapSubtext}</div>
        </div>
        <div class="psgc-stat-box">
          <div class="psgc-stat-label">${t('psgc_stat_gap_releg', {}, lang)}</div>
          <div class="psgc-stat-value">${relegGapValue} ${isEn ? 'Pts' : 'Poin'}</div>
          <div class="psgc-stat-subtext">${relegGapSubtext}</div>
        </div>
      </div>
    </div>
  `;

  // Section 2 HTML: Probability Matrix Cards
  const section2Html = `
    <div class="psgc-card">
      <div class="psgc-card-header">
        <h3 class="psgc-card-title">${t('psgc_matrix_title', {}, lang)}</h3>
        <p class="psgc-card-subtitle">${t('psgc_matrix_subtitle', {}, lang)}</p>
      </div>
      <div class="psgc-matrix-grid">
        <div class="psgc-prob-card">
          <div class="psgc-prob-header">
            <span class="psgc-prob-label">${t('psgc_prob_promotion', {}, lang)}</span>
          </div>
          <div class="psgc-prob-val">${probabilities.promotion}%</div>
          <div class="psgc-flat-bar-track">
            <div class="psgc-flat-bar-fill" style="width: ${Math.min(100, Math.max(0, probabilities.promotion))}%"></div>
          </div>
          <div class="psgc-prob-desc">${t('psgc_prob_promotion_desc', {}, lang)}</div>
        </div>
        <div class="psgc-prob-card">
          <div class="psgc-prob-header">
            <span class="psgc-prob-label">${t('psgc_prob_survival', {}, lang)}</span>
          </div>
          <div class="psgc-prob-val">${probabilities.survival}%</div>
          <div class="psgc-flat-bar-track">
            <div class="psgc-flat-bar-fill" style="width: ${Math.min(100, Math.max(0, probabilities.survival))}%"></div>
          </div>
          <div class="psgc-prob-desc">${t('psgc_prob_survival_desc', {}, lang)}</div>
        </div>
        <div class="psgc-prob-card">
          <div class="psgc-prob-header">
            <span class="psgc-prob-label">${t('psgc_prob_playoff', {}, lang)}</span>
          </div>
          <div class="psgc-prob-val">${probabilities.playoff}%</div>
          <div class="psgc-flat-bar-track">
            <div class="psgc-flat-bar-fill muted" style="width: ${Math.min(100, Math.max(0, probabilities.playoff))}%"></div>
          </div>
          <div class="psgc-prob-desc">${t('psgc_prob_playoff_desc', {}, lang)}</div>
        </div>
        <div class="psgc-prob-card">
          <div class="psgc-prob-header">
            <span class="psgc-prob-label">${t('psgc_prob_relegation', {}, lang)}</span>
          </div>
          <div class="psgc-prob-val">${probabilities.directRelegation}%</div>
          <div class="psgc-flat-bar-track">
            <div class="psgc-flat-bar-fill muted" style="width: ${Math.min(100, Math.max(0, probabilities.directRelegation))}%"></div>
          </div>
          <div class="psgc-prob-desc">${t('psgc_prob_relegation_desc', {}, lang)}</div>
        </div>
      </div>
    </div>
  `;

  // Section 3 HTML: Win Requirements Roadmap
  const calcRoadmapPct = (curr, target) => Math.min(100, Math.max(0, Math.round((Math.max(0, curr) / Math.max(1, target)) * 100)));
  const pctDirectSafety = calcRoadmapPct(hero.currentPoints, magicNumbers.directSafety.targetPoints);
  const pctFullSafety = calcRoadmapPct(hero.currentPoints, magicNumbers.fullSafety.targetPoints);
  const pctPromo = calcRoadmapPct(hero.currentPoints, magicNumbers.promotion.targetPoints);

  const section3Html = `
    <div class="psgc-card">
      <div class="psgc-card-header">
        <h3 class="psgc-card-title">${t('psgc_roadmap_title', {}, lang)}</h3>
        <p class="psgc-card-subtitle">${t('psgc_roadmap_subtitle', {}, lang)}</p>
      </div>
      <div class="psgc-roadmap-list">
        <!-- Target 1: Direct Safety -->
        <div class="psgc-roadmap-item">
          <div class="psgc-roadmap-info">
            <div class="psgc-roadmap-target">${t('psgc_target_direct_safety', {}, lang)}</div>
            <div class="psgc-roadmap-req">${t('psgc_pts_needed', { pts: magicNumbers.directSafety.ptsNeeded, wins: magicNumbers.directSafety.winsNeeded }, lang)}</div>
            <div class="psgc-roadmap-bar-row">
              <div class="psgc-flat-bar-track">
                <div class="psgc-flat-bar-fill" style="width: ${pctDirectSafety}%"></div>
              </div>
              <span class="psgc-roadmap-bar-meta">${hero.currentPoints}/${magicNumbers.directSafety.targetPoints} (${pctDirectSafety}%)</span>
            </div>
            <div class="psgc-roadmap-sub">${isEn ? `Current cushion: ${magicNumbers.directSafety.cushion >= 0 ? '+' : ''}${magicNumbers.directSafety.cushion} pts vs ${magicNumbers.directSafety.p10Club} (Target: ${magicNumbers.directSafety.targetPoints} pts)` : `Bantalan aman saat ini: ${magicNumbers.directSafety.cushion >= 0 ? '+' : ''}${magicNumbers.directSafety.cushion} poin atas ${magicNumbers.directSafety.p10Club} (Target pasti: ${magicNumbers.directSafety.targetPoints} poin)`}</div>
          </div>
          <div class="psgc-roadmap-status">
            <span class="psgc-badge">${t(magicNumbers.directSafety.statusKey, {}, lang)}</span>
          </div>
        </div>

        <!-- Target 2: Safe Zone Lock -->
        <div class="psgc-roadmap-item">
          <div class="psgc-roadmap-info">
            <div class="psgc-roadmap-target">${t('psgc_target_full_safety', {}, lang)}</div>
            <div class="psgc-roadmap-req">${t('psgc_pts_needed', { pts: magicNumbers.fullSafety.ptsNeeded, wins: magicNumbers.fullSafety.winsNeeded }, lang)}</div>
            <div class="psgc-roadmap-bar-row">
              <div class="psgc-flat-bar-track">
                <div class="psgc-flat-bar-fill" style="width: ${pctFullSafety}%"></div>
              </div>
              <span class="psgc-roadmap-bar-meta">${hero.currentPoints}/${magicNumbers.fullSafety.targetPoints} (${pctFullSafety}%)</span>
            </div>
            <div class="psgc-roadmap-sub">${isEn ? `Benchmark target: ${magicNumbers.fullSafety.targetPoints} pts (Projected P8 ~24-28 pts)` : `Target patokan: ${magicNumbers.fullSafety.targetPoints} poin (Proyeksi P8 ~24-28 poin)`}</div>
          </div>
          <div class="psgc-roadmap-status">
            <span class="psgc-badge">${t(magicNumbers.fullSafety.statusKey, {}, lang)}</span>
          </div>
        </div>

        <!-- Target 3: Promotion Challenge -->
        <div class="psgc-roadmap-item">
          <div class="psgc-roadmap-info">
            <div class="psgc-roadmap-target">${t('psgc_target_promotion', {}, lang)}</div>
            <div class="psgc-roadmap-req">${t('psgc_pts_needed', { pts: magicNumbers.promotion.ptsNeeded, wins: magicNumbers.promotion.winsNeeded }, lang)}</div>
            <div class="psgc-roadmap-bar-row">
              <div class="psgc-flat-bar-track">
                <div class="psgc-flat-bar-fill muted" style="width: ${pctPromo}%"></div>
              </div>
              <span class="psgc-roadmap-bar-meta">${hero.currentPoints}/${magicNumbers.promotion.targetPoints} (${pctPromo}%)</span>
            </div>
            <div class="psgc-roadmap-sub">${isEn ? `Benchmark target: ${magicNumbers.promotion.targetPoints} pts (Max achievable: ${hero.maxPossiblePoints} pts)` : `Target patokan: ${magicNumbers.promotion.targetPoints} poin (Maksimal poin: ${hero.maxPossiblePoints} poin)`}</div>
          </div>
          <div class="psgc-roadmap-status">
            <span class="psgc-badge">${t(magicNumbers.promotion.statusKey, {}, lang)}</span>
          </div>
        </div>
      </div>
    </div>
  `;

  // Section 4 HTML: Featured Next Matchday Preview Card + Subsequent Remaining Fixtures
  let section4BodyHtml = '';
  if (!fixtures || fixtures.length === 0) {
    section4BodyHtml = `
      <div class="psgc-empty-fixtures">
        <div class="psgc-empty-title">${t('psgc_fixtures_completed', {}, lang)}</div>
        <div class="psgc-empty-desc">${t('psgc_fixtures_completed_desc', {}, lang)}</div>
      </div>
    `;
  } else {
    const featuredFixture = fixtures[0];
    const subsequentFixtures = fixtures.slice(1);

    const featuredCardHtml = renderFeaturedMatchPreviewHtml(featuredFixture, hero, lang);
    const mobilePreviewLimit = 3;
    const extraFixturesCount = Math.max(0, subsequentFixtures.length - mobilePreviewLimit);
    const subsequentCardsHtml = subsequentFixtures
      .map((f, idx) => renderCompactFixtureCard(f, hero, lang, idx >= mobilePreviewLimit ? 'psgc-mobile-extra-card' : ''))
      .join('');

    const toggleFixturesBtnHtml = extraFixturesCount > 0
      ? `
        <button type="button" id="btn-psgc-toggle-fixtures" class="psgc-mobile-fixtures-toggle-btn" aria-expanded="false" data-extra-count="${extraFixturesCount}">
          ${t('psgc_show_all_fixtures', { count: extraFixturesCount }, lang)}
        </button>
      `
      : '';

    const subsequentSectionHtml = subsequentFixtures.length > 0
      ? `
        <div class="psgc-subsequent-wrap">
          <div class="psgc-subsequent-header">
            <h4 class="psgc-subsequent-title">${t('psgc_feat_remaining_heading', {}, lang)}</h4>
          </div>
          <div class="psgc-fixtures-stream psgc-compact-stream">
            ${subsequentCardsHtml}
          </div>
          ${toggleFixturesBtnHtml}
        </div>
      `
      : '';

    section4BodyHtml = `
      ${featuredCardHtml}
      ${subsequentSectionHtml}
    `;
  }

  const section4Html = `
    <div class="psgc-card">
      <div class="psgc-card-header">
        <h3 class="psgc-card-title">${t('psgc_fixtures_title', {}, lang)}</h3>
        <p class="psgc-card-subtitle">${t('psgc_fixtures_subtitle', {}, lang)}</p>
      </div>
      <div class="psgc-fixtures-stream">
        ${section4BodyHtml}
      </div>
    </div>
  `;

  container.innerHTML = `
    <div class="psgc-panel-container">
      ${section1Html}
      ${section2Html}
      ${section3Html}
      ${section4Html}
    </div>
  `;

  // Interactive mobile Show All / Show Less toggle for remaining fixtures
  const toggleFixturesBtn = container.querySelector('#btn-psgc-toggle-fixtures');
  const compactStream = container.querySelector('.psgc-compact-stream');
  if (toggleFixturesBtn && compactStream) {
    toggleFixturesBtn.addEventListener('click', () => {
      const expanded = compactStream.classList.toggle('is-expanded');
      toggleFixturesBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      const count = Number(toggleFixturesBtn.getAttribute('data-extra-count') || 0);
      toggleFixturesBtn.textContent = expanded
        ? t('psgc_show_less_fixtures', {}, lang)
        : t('psgc_show_all_fixtures', { count }, lang);
    });
  }

  // Snappy rolling count-up numbers & progress bar sweep (desktop + mobile)
  animatePsgcOddsMetrics(container);
}

/**
 * Animate numeric KPIs, probability percentages, and progress bars
 * with a snappy ~260ms ease-out count-up (respects prefers-reduced-motion).
 */
function animatePsgcOddsMetrics(container) {
  if (!container || typeof window === 'undefined') return;
  const reduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  // 1. Animate flat progress bars from 0% -> target width
  const bars = container.querySelectorAll('.psgc-flat-bar-fill');
  bars.forEach((bar) => {
    const targetWidth = bar.style.width;
    if (!targetWidth || targetWidth === '0%') return;
    bar.style.transition = 'none';
    bar.style.width = '0%';
    void bar.offsetWidth;
    requestAnimationFrame(() => {
      bar.style.transition = 'width 0.42s cubic-bezier(0.22, 1, 0.36, 1)';
      bar.style.width = targetWidth;
    });
  });

  // 2. Rolling count-up for Hero KPI values & Probability Matrix percentages
  const numberEls = container.querySelectorAll('.psgc-stat-value, .psgc-prob-val');
  const duration = 260;
  const startTime = performance.now();

  const items = [];
  numberEls.forEach((el) => {
    const raw = (el.textContent || '').trim();
    const match = raw.match(/^([^0-9+-]*)([+-]?\d+(?:\.\d+)?)(.*)$/);
    if (!match) return;
    const prefix = match[1];
    const numStr = match[2];
    const suffix = match[3];
    const target = parseFloat(numStr);
    if (isNaN(target) || target === 0) return;
    const hasPlus = numStr.startsWith('+');
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
    items.push({ el, prefix, suffix, target, hasPlus, decimals, finalText: raw });
  });

  if (items.length === 0) return;

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    // Ease-out cubic
    const eased = 1 - Math.pow(1 - progress, 3);

    items.forEach((item) => {
      if (progress >= 1) {
        item.el.textContent = item.finalText;
        return;
      }
      const current = item.target * eased;
      const formatted =
        item.decimals > 0
          ? current.toFixed(item.decimals)
          : String(Math.round(current));
      const sign = item.hasPlus && current > 0 ? '+' : '';
      item.el.textContent = `${item.prefix}${sign}${formatted}${item.suffix}`;
    });

    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

// Make accessible to other modules and global scripts
if (typeof window !== 'undefined') {
  window.renderPsgcOddsPanel = renderPsgcOddsPanel;
  window.calculatePsgcOdds = calculatePsgcOdds;
  window.renderFeaturedMatchPreviewHtml = renderFeaturedMatchPreviewHtml;
  window.renderCompactFixtureCard = renderCompactFixtureCard;
  window.computeSingleMatchProbabilities = computeSingleMatchProbabilities;
  window.generateDynamicTacticalNarrative = generateDynamicTacticalNarrative;
  window.buildMatchOutcomeScenarios = buildMatchOutcomeScenarios;
  window.computeRivalsAboveOutlook = computeRivalsAboveOutlook;
}
