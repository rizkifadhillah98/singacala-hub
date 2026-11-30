// ==========================================================================
// STORY POSTER GENERATOR - 1080x1920 (9:16) Broadcast PNG for Simulator
// ==========================================================================

import { getLanguage, t } from './i18n.js';
import { showToast } from './utils.js';
import { getClubColor } from './progression-chart.js';

const CANVAS_W = 1080;
const CANVAS_H = 1920;

let latestPosterBlob = null;
let latestPosterFilename = 'singacala-prediksi-klasemen.png';

/**
 * Draw a rounded rectangle path on a 2D canvas context
 */
function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Load a single image URL with timeout and optional CORS mode
 */
function loadImageElement(src, { useCors = true, timeoutMs = 3500 } = {}) {
  return new Promise((resolve) => {
    if (!src || typeof src !== 'string') {
      resolve(null);
      return;
    }
    const img = new Image();
    if (useCors) img.crossOrigin = 'anonymous';
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      finish(img.naturalWidth > 0 ? img : null);
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(null);
    };
    img.src = src;
  });
}

/**
 * Attempt CORS-safe image loading for club logos (never taints the canvas).
 * 1. First checks local same-origin static cache `./assets/logos/<filename>` (works everywhere,
 *    even on static hosting or without server restart, 0ms latency, zero CORS issues).
 * 2. Falls back to same-origin `/api/logo-proxy?url=...` on Express server.
 * 3. Falls back to direct CORS loading if host supports Access-Control-Allow-Origin.
 */
async function loadImageCorsSafe(url) {
  if (!url || typeof url !== 'string') return null;

  // Same-origin relative URLs can load directly
  if (url.startsWith('/') || url.startsWith('./') || url.startsWith('data:')) {
    return loadImageElement(url, { useCors: false, timeoutMs: 2500 });
  }

  // 1. Try local static logo cache first (e.g. ./assets/logos/204.png)
  try {
    const parsed = new URL(url);
    const filename = parsed.pathname.split('/').filter(Boolean).pop();
    if (filename && /^[a-zA-Z0-9._-]+\.(png|webp|jpg|jpeg|svg)$/i.test(filename)) {
      const localImg = await loadImageElement(`./assets/logos/${filename}`, {
        useCors: false,
        timeoutMs: 2000,
      });
      if (localImg) return localImg;
    }
  } catch (_) {}

  // 2. Try same-origin proxy (Express server.js)
  if (/^https:\/\//i.test(url)) {
    const proxiedUrl = `/api/logo-proxy?url=${encodeURIComponent(url)}`;
    const proxiedImg = await loadImageElement(proxiedUrl, { useCors: true, timeoutMs: 3500 });
    if (proxiedImg) return proxiedImg;
  }

  // 3. Fallback: direct CORS fetch
  return loadImageElement(url, { useCors: true, timeoutMs: 2000 });
}

function getClubMonogram(clubName) {
  if (!clubName) return 'FC';
  const clean = clubName.replace(/\s*\([^)]*\)/g, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  if (words[0].length <= 4 && words[0] === words[0].toUpperCase()) {
    return words[0].slice(0, 4);
  }
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function getZoneMeta(pos, lang) {
  const isEn = lang === 'en';
  if (pos === 1) {
    return {
      color: '#00e676',
      bg: 'rgba(0, 230, 118, 0.14)',
      border: 'rgba(0, 230, 118, 0.42)',
      label: isEn ? 'GRAND FINAL & AUTO PROMOTION' : 'GRAND FINAL & PROMOSI OTOMATIS',
    };
  }
  if (pos === 2) {
    return {
      color: '#38bdf8',
      bg: 'rgba(56, 189, 248, 0.14)',
      border: 'rgba(56, 189, 248, 0.42)',
      label: isEn ? 'PROMOTION PLAY-OFF' : 'BABAK PLAY-OFF PROMOSI',
    };
  }
  if (pos === 9) {
    return {
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.14)',
      border: 'rgba(245, 158, 11, 0.42)',
      label: isEn ? 'RELEGATION PLAY-OFF' : 'BABAK PLAY-OFF DEGRADASI',
    };
  }
  if (pos === 10) {
    return {
      color: '#ef4444',
      bg: 'rgba(239, 68, 68, 0.14)',
      border: 'rgba(239, 68, 68, 0.42)',
      label: isEn ? 'DIRECT RELEGATION' : 'DEGRADASI LANGSUNG',
    };
  }
  return {
    color: '#cbd5e1',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.3)',
    label: isEn ? 'SAFE IN LIGA 2' : 'BERTAHAN DI LIGA 2',
  };
}

function drawClubBadge(ctx, img, clubName, cx, cy, radius, idx) {
  ctx.save();
  if (img) {
    const maxBox = radius * 2;
    const ratio = img.naturalWidth / (img.naturalHeight || 1);
    let drawW = maxBox;
    let drawH = maxBox;
    if (ratio > 1) {
      drawH = maxBox / ratio;
    } else if (ratio < 1) {
      drawW = maxBox * ratio;
    }
    ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  } else {
    const color = getClubColor(clubName, idx);
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 1;

    const mono = getClubMonogram(clubName);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(radius * 0.68)}px "Plus Jakarta Sans", "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mono, cx, cy + 1);
  }
  ctx.restore();
}

function truncateText(ctx, text, maxWidth) {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 2 && ctx.measureText(trimmed + '…').width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed + '…';
}

/**
 * Render the 1080x1920 Dark Broadcast Editorial Story Poster onto the target canvas
 */
export async function renderStoryPosterCanvas(canvas, payload) {
  if (!canvas || !payload || !Array.isArray(payload.standings)) return null;

  const lang = getLanguage();
  const isEn = lang === 'en';
  const { standings, ftCount = 0, totalMatches = 135, isSeasonComplete = false } = payload;

  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Ensure web fonts are ready before drawing
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch (_) {}
  }

  // Preload logos in parallel (CORS-safe with fallback)
  const logoImages = await Promise.all(
    standings.map((team) => loadImageCorsSafe(team.logo))
  );

  const psgcIdx = standings.findIndex(
    (team) => team.klub && team.klub.toLowerCase().includes('psgc')
  );
  const psgcTeam = psgcIdx >= 0 ? standings[psgcIdx] : standings[0];
  const psgcPos = psgcIdx >= 0 ? psgcIdx + 1 : 1;
  const psgcZone = getZoneMeta(psgcPos, lang);

  // ========================================================================
  // 1. BACKGROUND: BROADCAST DARK EDITORIAL + METALLIC GEOMETRY
  // ========================================================================
  const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  bgGrad.addColorStop(0, '#07090d');
  bgGrad.addColorStop(0.5, '#0b0e15');
  bgGrad.addColorStop(1, '#06070a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Top-right subtle radial aura tinted by PSGC's predicted zone
  const auraGrad = ctx.createRadialGradient(920, 260, 40, 920, 260, 620);
  auraGrad.addColorStop(0, psgcZone.bg);
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGrad;
  ctx.fillRect(0, 0, CANVAS_W, 920);

  // Metallic broadcast curved swoosh in upper right (echoes site header)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(420, 0);
  ctx.bezierCurveTo(640, 60, 860, 210, CANVAS_W, 380);
  ctx.lineTo(CANVAS_W, 0);
  ctx.closePath();
  const swooshGrad = ctx.createLinearGradient(420, 0, CANVAS_W, 380);
  swooshGrad.addColorStop(0, 'rgba(148, 163, 184, 0.08)');
  swooshGrad.addColorStop(1, 'rgba(15, 23, 42, 0.02)');
  ctx.fillStyle = swooshGrad;
  ctx.fill();
  ctx.restore();

  // ========================================================================
  // 2. TOP MASTHEAD (y: 72 - 250)
  // ========================================================================
  const padX = 64;

  // Left brand pill
  roundRectPath(ctx, padX, 76, 390, 48, 24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(padX + 26, 100, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#00e676';
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 20px "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SINGACALA HUB • 2026/27', padX + 46, 101);

  // Right progress pill
  const progressText = isSeasonComplete
    ? (isEn ? 'GRUP A • FULL 27 MW' : 'GRUP A • 27/27 PEKAN')
    : (isEn ? `GRUP A • ${ftCount}/${totalMatches} MATCHES` : `GRUP A • ${ftCount}/${totalMatches} LAGA`);
  ctx.font = '700 20px "Inter", sans-serif';
  const progWidth = Math.max(250, ctx.measureText(progressText).width + 44);
  roundRectPath(ctx, CANVAS_W - padX - progWidth, 76, progWidth, 48, 24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText(progressText, CANVAS_W - padX - progWidth / 2, 101);

  // Main Headline
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(t('poster_headline', {}, lang), padX, 198);

  // Sub-headline
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 24px "Inter", sans-serif';
  ctx.fillText(t('poster_subheadline', {}, lang), padX, 238);

  // ========================================================================
  // 3. PSGC SPOTLIGHT HERO CARD (y: 274 - 548)
  // ========================================================================
  const heroY = 274;
  const heroH = 264;
  const heroW = CANVAS_W - padX * 2;

  roundRectPath(ctx, padX, heroY, heroW, heroH, 28);
  const heroGrad = ctx.createLinearGradient(padX, heroY, padX + heroW, heroY + heroH);
  heroGrad.addColorStop(0, '#131824');
  heroGrad.addColorStop(1, '#0e1118');
  ctx.fillStyle = heroGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = psgcZone.border;
  ctx.stroke();

  // Left vertical accent stripe inside hero card
  ctx.save();
  roundRectPath(ctx, padX, heroY, heroW, heroH, 28);
  ctx.clip();
  ctx.fillStyle = psgcZone.color;
  ctx.fillRect(padX, heroY, 10, heroH);
  ctx.restore();

  // PSGC Logo
  drawClubBadge(
    ctx,
    psgcIdx >= 0 ? logoImages[psgcIdx] : null,
    psgcTeam.klub,
    padX + 92,
    heroY + 102,
    56,
    psgcIdx >= 0 ? psgcIdx : 0
  );

  // PSGC Label & Name
  ctx.fillStyle = '#94a3b8';
  ctx.font = '800 18px "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(t('poster_psgc_tag', {}, lang), padX + 174, heroY + 68);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText(truncateText(ctx, psgcTeam.klub.toUpperCase(), 480), padX + 174, heroY + 114);

  // Zone Verdict Pill
  ctx.font = '800 19px "Inter", sans-serif';
  const verdictW = ctx.measureText(psgcZone.label).width + 36;
  roundRectPath(ctx, padX + 174, heroY + 132, verdictW, 40, 20);
  ctx.fillStyle = psgcZone.bg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = psgcZone.border;
  ctx.stroke();

  ctx.fillStyle = psgcZone.color;
  ctx.textBaseline = 'middle';
  ctx.fillText(psgcZone.label, padX + 192, heroY + 153);

  // Huge Broadcast Rank Number on Right
  ctx.fillStyle = psgcZone.color;
  ctx.font = '900 112px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`#${psgcPos}`, padX + heroW - 40, heroY + 152);

  // Bottom 3 KPI chips inside hero card
  const kpiY = heroY + 196;
  const gdSign = psgcTeam.gd > 0 ? `+${psgcTeam.gd}` : `${psgcTeam.gd}`;
  const kpiItems = [
    { label: isEn ? 'POINTS' : 'POIN', val: `${psgcTeam.poin}` },
    { label: isEn ? 'RECORD (W-D-L)' : 'REKOR (M-S-K)', val: `${psgcTeam.menang}-${psgcTeam.seri}-${psgcTeam.kalah}` },
    { label: isEn ? 'GOAL DIFF' : 'SELISIH GOL', val: gdSign },
  ];
  const kpiStartX = padX + 36;
  const kpiGap = 24;
  const kpiW = (heroW - 72 - kpiGap * 2) / 3;

  kpiItems.forEach((kpi, idx) => {
    const x = kpiStartX + idx * (kpiW + kpiGap);
    roundRectPath(ctx, x, kpiY, kpiW, 48, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 16px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(kpi.label, x + 16, kpiY + 25);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Inter", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(kpi.val, x + kpiW - 16, kpiY + 25);
  });

  // ========================================================================
  // 4. FULL 10-CLUB STANDINGS TABLE (y: 574 - 1674)
  // ========================================================================
  const tableY = 574;
  const headerH = 68;
  const rowH = 101;
  const tableH = headerH + standings.length * rowH + 16;

  roundRectPath(ctx, padX, tableY, heroW, tableH, 26);
  ctx.fillStyle = '#0e1118';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#202635';
  ctx.stroke();

  // Table header background
  ctx.save();
  roundRectPath(ctx, padX, tableY, heroW, headerH, 26);
  ctx.clip();
  ctx.fillStyle = '#141925';
  ctx.fillRect(padX, tableY, heroW, headerH);
  ctx.restore();

  // Column X positions
  const colPosX = padX + 54;
  const colClubX = padX + 124;
  const colPlayedX = padX + heroW - 265;
  const colGdX = padX + heroW - 160;
  const colPtsX = padX + heroW - 56;

  ctx.fillStyle = '#64748b';
  ctx.font = '800 19px "Inter", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('POS', colPosX, tableY + headerH / 2);
  ctx.textAlign = 'left';
  ctx.fillText(isEn ? 'CLUB' : 'KLUB', colClubX, tableY + headerH / 2);
  ctx.textAlign = 'center';
  ctx.fillText(isEn ? 'P' : 'MN', colPlayedX, tableY + headerH / 2);
  ctx.fillText(isEn ? 'GD' : 'SG', colGdX, tableY + headerH / 2);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(isEn ? 'PTS' : 'POIN', colPtsX, tableY + headerH / 2);

  // Render 10 rows
  standings.forEach((team, idx) => {
    const pos = idx + 1;
    const ry = tableY + headerH + idx * rowH;
    const isPsgc = team.klub && team.klub.toLowerCase().includes('psgc');
    const rowZone = getZoneMeta(pos, lang);

    // Subtle highlight for PSGC row
    if (isPsgc) {
      ctx.fillStyle = 'rgba(0, 230, 118, 0.08)';
      ctx.fillRect(padX + 2, ry, heroW - 4, rowH);
    } else if (idx % 2 === 1) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.015)';
      ctx.fillRect(padX + 2, ry, heroW - 4, rowH);
    }

    // Row divider
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX + 18, ry);
      ctx.lineTo(padX + heroW - 18, ry);
      ctx.stroke();
    }

    // Zone bar on left edge (P1, P2, P9, P10)
    if (pos === 1 || pos === 2 || pos === 9 || pos === 10) {
      roundRectPath(ctx, padX + 8, ry + 16, 7, rowH - 32, 4);
      ctx.fillStyle = rowZone.color;
      ctx.fill();
    }

    const midY = ry + rowH / 2;

    // Position number
    ctx.fillStyle = pos <= 2 ? rowZone.color : pos >= 9 ? rowZone.color : '#e2e8f0';
    ctx.font = '800 28px "Plus Jakarta Sans", "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pos}`, colPosX, midY);

    // Club logo / monogram
    drawClubBadge(ctx, logoImages[idx], team.klub, colClubX + 26, midY, 27, idx);

    // Club Name
    ctx.fillStyle = isPsgc ? '#ffffff' : '#e2e8f0';
    ctx.font = `${isPsgc ? '800' : '700'} 27px "Inter", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(truncateText(ctx, team.klub, 445), colClubX + 70, midY);

    // Played
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 25px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${team.main}`, colPlayedX, midY);

    // GD
    const rowGd = team.gd > 0 ? `+${team.gd}` : `${team.gd}`;
    ctx.fillStyle = team.gd > 0 ? '#10b981' : team.gd < 0 ? '#f87171' : '#94a3b8';
    ctx.font = '700 25px "Inter", sans-serif';
    ctx.fillText(rowGd, colGdX, midY);

    // Points
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px "Plus Jakarta Sans", "Inter", sans-serif';
    ctx.fillText(`${team.poin}`, colPtsX, midY);
  });

  // ========================================================================
  // 5. ZONE LEGEND & WATERMARK FOOTER (y: 1712 - 1872)
  // ========================================================================
  const legendY = tableY + tableH + 34;
  const legends = [
    { color: '#00e676', text: isEn ? 'P1 Auto Promotion' : 'P1 Promosi Otomatis' },
    { color: '#38bdf8', text: isEn ? 'P2 Promo Play-off' : 'P2 Play-off Promosi' },
    { color: '#f59e0b', text: isEn ? 'P9 Releg. Play-off' : 'P9 Play-off Degradasi' },
    { color: '#ef4444', text: isEn ? 'P10 Relegation' : 'P10 Degradasi' },
  ];

  const legColW = heroW / 2;
  legends.forEach((leg, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const lx = padX + col * legColW + 8;
    const ly = legendY + row * 38;

    roundRectPath(ctx, lx, ly - 8, 16, 16, 4);
    ctx.fillStyle = leg.color;
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 20px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(leg.text, lx + 26, ly);
  });

  // Footer hairline & watermark
  const footerY = CANVAS_H - 64;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 34);
  ctx.lineTo(CANVAS_W - padX, footerY - 34);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = '700 20px "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SINGACALA HUB • UNOFFICIAL FAN-MADE SIMULATOR', padX, footerY);

  const nowStr = new Date().toLocaleDateString(isEn ? 'en-GB' : 'id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  ctx.textAlign = 'right';
  ctx.fillText(nowStr, CANVAS_W - padX, footerY);

  // Convert to PNG blob for instant download / native share
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      latestPosterBlob = blob;
      latestPosterFilename = `singacala-prediksi-klasemen-2026-27.png`;
      resolve(blob);
    }, 'image/png');
  });
}

export function closeStoryPosterModal() {
  const backdrop = document.getElementById('story-poster-backdrop');
  if (!backdrop) return;
  backdrop.classList.remove('show');
  document.body.style.overflow = '';
}

export async function openStoryPosterModal(payload) {
  const backdrop = document.getElementById('story-poster-backdrop');
  const canvas = document.getElementById('story-poster-canvas');
  const titleEl = document.getElementById('story-poster-title');
  const subEl = document.getElementById('story-poster-subtitle');
  const closeBtn = document.getElementById('btn-close-story-poster');
  const downloadLabel = document.getElementById('btn-poster-download-label');
  const shareBtn = document.getElementById('btn-poster-share');
  const shareLabel = document.getElementById('btn-poster-share-label');

  if (!backdrop || !canvas) return;

  const lang = getLanguage();
  if (titleEl) titleEl.textContent = t('poster_modal_title', {}, lang);
  if (subEl) subEl.textContent = t('poster_modal_subtitle', {}, lang);
  if (closeBtn) closeBtn.setAttribute('aria-label', t('poster_close_aria', {}, lang));
  if (downloadLabel) downloadLabel.textContent = t('poster_btn_download', {}, lang);
  if (shareLabel) shareLabel.textContent = t('poster_btn_share', {}, lang);

  backdrop.classList.add('show');
  document.body.style.overflow = 'hidden';

  const blob = await renderStoryPosterCanvas(canvas, payload);

  // Show native Share button if browser supports sharing PNG files
  if (shareBtn) {
    let canNativeShare = false;
    if (blob && navigator.share && navigator.canShare) {
      try {
        const testFile = new File([blob], latestPosterFilename, { type: 'image/png' });
        canNativeShare = navigator.canShare({ files: [testFile] });
      } catch (_) {
        canNativeShare = false;
      }
    }
    shareBtn.style.display = canNativeShare ? 'inline-flex' : 'none';
  }
}

let storyPosterBound = false;

export function setupStoryPosterModal() {
  if (storyPosterBound) return;
  storyPosterBound = true;

  const backdrop = document.getElementById('story-poster-backdrop');
  const closeBtn = document.getElementById('btn-close-story-poster');
  const downloadBtn = document.getElementById('btn-poster-download');
  const shareBtn = document.getElementById('btn-poster-share');

  if (closeBtn) {
    closeBtn.addEventListener('click', closeStoryPosterModal);
  }

  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeStoryPosterModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop && backdrop.classList.contains('show')) {
      closeStoryPosterModal();
    }
  });

  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      const lang = getLanguage();
      if (!latestPosterBlob) {
        const canvas = document.getElementById('story-poster-canvas');
        if (!canvas) return;
        const dataUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = latestPosterFilename;
        a.click();
      } else {
        const url = URL.createObjectURL(latestPosterBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = latestPosterFilename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      showToast(t('poster_toast_title', {}, lang), t('poster_toast_downloaded', {}, lang), '📸', 3000);
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      if (!latestPosterBlob || !navigator.share) return;
      const lang = getLanguage();
      try {
        const file = new File([latestPosterBlob], latestPosterFilename, { type: 'image/png' });
        await navigator.share({
          title: t('poster_share_title', {}, lang),
          text: t('poster_share_text', {}, lang),
          files: [file],
        });
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          showToast(t('poster_toast_title', {}, lang), t('poster_toast_share_fallback', {}, lang), 'ℹ️', 3000);
        }
      }
    });
  }
}
