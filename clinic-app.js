const SHEET_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyoiZsRemU1Du7XfzMuK_7z6Pm0h51NSo4rrtdk5h7bxsCf-aLkgMZOPXQIZHf7qZ4KRA/exec';
const TREATMENTS = [
  {
    id: 'consult',
    name: 'General Skin & Hair Consultation',
    category: 'Consultation',
    duration: '20 mins · In-Clinic',
    desc: 'Comprehensive dermatological evaluation by Dr. Surya & clinical team for acute or chronic skin, nail, and scalp conditions.',
    note: 'Recommended first step before peels or laser sessions',
    price: '₹400',
    priceSub: 'Consultation fee'
  },
  {
    id: 'peel',
    name: 'Medical Chemical Peel',
    category: 'Acne & Pigmentation',
    duration: '30 mins · Mild peeling 2–3 days',
    desc: 'Targeted dermatological exfoliation to improve active acne, post-acne marks, uneven tone, and melasma.',
    note: 'Pause scrubs & retinoids 3 days prior',
    price: 'From ₹1,500',
    priceSub: 'Per session · Peel type post-eval'
  },
  {
    id: 'hydrafacial',
    name: 'HydraFacial & Medi-Facial',
    category: 'Glow & Rejuvenation',
    duration: '45 mins · Zero downtime',
    desc: 'Deep pore cleansing, gentle extraction, and antioxidant hydration designed for dull, congested, or dehydrated skin.',
    note: 'Event-ready glow with immediate comfort',
    price: 'From ₹2,500',
    priceSub: 'Per session'
  },
  {
    id: 'acne-scar',
    name: 'Acne & Scar Revision Protocol',
    category: 'Acne & Pigmentation',
    duration: '30–45 mins · Custom plan',
    desc: 'Combination medical therapy, microneedling, or resurfacing tailored to stubborn breakouts and textural acne scars.',
    note: 'Personalized multi-visit roadmap',
    price: 'Post-Evaluation',
    priceSub: 'Quoted after skin assessment'
  },
  {
    id: 'laser-hair',
    name: 'Laser Hair Reduction',
    category: 'Laser & Hair',
    duration: '20–45 mins · Zero downtime',
    desc: 'Medical-grade diode laser hair reduction for facial and body areas with cooling comfort and progressive reduction.',
    note: 'Shave area 24 hrs prior; avoid waxing',
    price: 'Post-Evaluation',
    priceSub: 'Single & package options'
  },
  {
    id: 'prp',
    name: 'PRP Hair & Skin Therapy',
    category: 'Laser & Hair',
    duration: '45 mins · Minimal downtime',
    desc: 'Platelet-rich plasma growth factor therapy supporting hair follicle density in thinning areas and skin rejuvenation.',
    note: 'Performed under strict sterile protocol',
    price: 'Post-Evaluation',
    priceSub: 'Session plan after scalp exam'
  },
  {
    id: 'pigmentation',
    name: 'Pigmentation & Tan Correction',
    category: 'Acne & Pigmentation',
    duration: '30 mins · Gentle recovery',
    desc: 'Targeted brightening peels and medical barrier therapy for sun tan, dark patches, and perioral pigmentation.',
    note: 'Strict daily sunscreen protocol advised',
    price: 'From ₹1,800',
    priceSub: 'Per session'
  },
  {
    id: 'wart-mole',
    name: 'Wart, Skin Tag & Mole Removal',
    category: 'Glow & Rejuvenation',
    duration: '25 mins · Local numbing',
    desc: 'Precision radiofrequency or minor dermatological removal of benign skin tags, warts, and raised lesions.',
    note: 'Quick outpatient procedure',
    price: 'Post-Evaluation',
    priceSub: 'Depends on lesion count & size'
  }
];

const PETAL_COUNT = 12;

const PETAL_SVG_AMBIENT = `
  <svg viewBox="-320 -170 640 820" fill="none" xmlns="http://www.w3.org/2000/svg">
    <g id="marigoldUnfurlGroup">
      ${Array.from({ length: PETAL_COUNT }, (_, i) => {
        const fill = i % 2 === 0 ? '#F8B817' : '#E88A1A';
        return `<path class="unfurl-petal" data-index="${i}" d="M0,-124 C28,-86 32,-34 0,-8 C-32,-34 -28,-86 0,-124 Z" fill="${fill}" fill-opacity="0.88" />`;
      }).join('')}
      <circle id="marigoldCore" cx="0" cy="0" r="22" fill="#FAF7F2" stroke="#E88A1A" stroke-width="2.2" />
    </g>
  </svg>
`;

const PETAL_CORNER_SVG = `
  <svg class="card-petal" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g transform="translate(82,18)">
      <path d="M0,0 C-18,4 -32,18 -36,36 C-18,32 -4,18 0,0 Z" fill="#F8B817"/>
      <path d="M0,0 C-8,20 -8,40 2,54 C12,38 12,18 0,0 Z" fill="#E88A1A"/>
      <path d="M0,0 C-22,-6 -42,-4 -54,8 C-38,16 -18,14 0,0 Z" fill="#E88A1A"/>
    </g>
  </svg>
`;

const STORAGE_KEY = 'marigold_selected_services_v1';

function loadSelectedIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set(['consult']);
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) && arr.length ? arr : ['consult']);
  } catch (_) {
    return new Set(['consult']);
  }
}

function saveSelectedIds(setObj) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(setObj)));
  } catch (_) {}
}

function sanitizeSheetCell(val) {
  const str = String(val ?? '').trim();
  if (/^[=+\-@\t\r]/.test(str)) return "'" + str;
  return str;
}

const selectedIds = loadSelectedIds();
let petalPulseBoost = 0;
let pulseFrameId = null;

function triggerPetalPulse() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  petalPulseBoost = 1;
  if (pulseFrameId) cancelAnimationFrame(pulseFrameId);

  function decayPulse() {
    petalPulseBoost *= 0.88;
    if (window.__marigoldUpdateUnfurl) window.__marigoldUpdateUnfurl();
    if (petalPulseBoost > 0.015) {
      pulseFrameId = requestAnimationFrame(decayPulse);
    } else {
      petalPulseBoost = 0;
      if (window.__marigoldUpdateUnfurl) window.__marigoldUpdateUnfurl();
    }
  }

  pulseFrameId = requestAnimationFrame(decayPulse);
}

function toggleSelect(id, onAfterChange) {
  if (selectedIds.has(id)) {
    selectedIds.delete(id);
  } else {
    selectedIds.add(id);
  }
  saveSelectedIds(selectedIds);
  if (typeof onAfterChange === 'function') onAfterChange();
  updateStickyBar();
  triggerPetalPulse();
}

function updateStickyBar() {
  const stickyBar = document.getElementById('stickyBar');
  if (!stickyBar) return;
  const chosen = TREATMENTS.filter(t => selectedIds.has(t.id));
  if (!chosen.length) {
    stickyBar.classList.add('hidden');
    return;
  }
  stickyBar.classList.remove('hidden');
  document.getElementById('stickyCount').textContent = `${chosen.length} Service${chosen.length > 1 ? 's' : ''} Selected`;
  document.getElementById('stickyNames').textContent = chosen.map(c => c.name).join(' · ');
}

function renderCatalog({ limit = null, filterCat = 'All', query = '', containerId = 'treatmentGrid' } = {}) {
  const grid = document.getElementById(containerId);
  if (!grid) return;

  let filtered = TREATMENTS.filter(t => {
    const matchesCat = filterCat === 'All' || t.category === filterCat;
    const q = query.toLowerCase().trim();
    const matchesSearch = !q ||
      t.name.toLowerCase().includes(q) ||
      t.desc.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  if (typeof limit === 'number') filtered = filtered.slice(0, limit);

  if (!filtered.length) {
    grid.innerHTML = `<div style="grid-column:1/-1;padding:28px;background:var(--surface);border:1px solid var(--border);border-radius:10px;text-align:center;color:var(--ink-muted);">
      No matching treatments found. You can still request a <a href="book.html" style="color:var(--espresso);font-weight:700;text-decoration:underline;">General Skin &amp; Hair Consultation</a>.
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map(t => {
    const isSelected = selectedIds.has(t.id);
    return `
      <article class="t-card ${isSelected ? 'selected' : ''}">
        ${PETAL_CORNER_SVG}
        <div>
          <div class="t-meta">
            <span class="t-cat">${t.category}</span>
            <span class="t-time">${t.duration}</span>
          </div>
          <h3>${t.name}</h3>
          <p class="t-desc">${t.desc}</p>
          <div class="t-note">${t.note}</div>
        </div>
        <div class="t-footer">
          <div class="t-price">
            <strong>${t.price}</strong>
            <span>${t.priceSub}</span>
          </div>
          <button class="btn-select" onclick="toggleSelect('${t.id}', () => renderCatalog({ limit: ${limit}, filterCat: '${filterCat}', query: '${query.replace(/'/g, "\\'")}', containerId: '${containerId}' }))">
            ${isSelected ? '✓ Selected' : '+ Select'}
          </button>
        </div>
      </article>
    `;
  }).join('');
}

function initScrollPetal() {
  const ambient = document.getElementById('ambientPetal');
  if (!ambient) return;
  ambient.innerHTML = PETAL_SVG_AMBIENT;

  const petals = Array.from(ambient.querySelectorAll('.unfurl-petal'));
  const core = ambient.querySelector('#marigoldCore');
  const total = petals.length || PETAL_COUNT;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let ticking = false;

  function updateUnfurl() {
    ticking = false;
    const maxScroll = 680;
    const raw = reducedMotion ? 0 : Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    const t = 1 - Math.pow(1 - raw, 2.2);

    // Graceful S-curve along the vertical descent (sinusoidal bend so it curves smoothly)
    const sCurveX = Math.sin(t * Math.PI * 1.35) * 44 * t;

    petals.forEach((petal, idx) => {
      const normalized = (idx - (total - 1) / 2) / ((total - 1) / 2); // -1 to +1
      const baseAngle = (idx - (total - 1) / 2) * (360 / total);

      const tx = sCurveX + normalized * 92 * t + Math.sin(t * Math.PI) * 14 * normalized;
      const ty = 390 * t + Math.sin(t * Math.PI) * 20;

      const angle = baseAngle + t * 36 + Math.sin(t * Math.PI * 1.2) * 12 * normalized;
      const petalScale = 1 + t * 0.96 + petalPulseBoost * 0.16;

      petal.setAttribute(
        'transform',
        `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${petalScale.toFixed(3)})`
      );
    });

    if (core) {
      const coreOpacity = Math.max(0, 1 - t * 2.4);
      const coreScale = Math.max(0.01, 1 - t * 0.85);
      core.setAttribute('transform', `scale(${coreScale.toFixed(3)})`);
      core.setAttribute('opacity', coreOpacity.toFixed(2));
      core.style.visibility = coreOpacity <= 0.02 ? 'hidden' : 'visible';
    }
  }

  window.__marigoldUpdateUnfurl = updateUnfurl;
  updateUnfurl();

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateUnfurl);
      ticking = true;
    }
  }, { passive: true });
}