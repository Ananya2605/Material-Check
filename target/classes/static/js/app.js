const API = '/api/materials';

const PARTS = {
  shaft: {
    label: 'Shaft',
    img: 'img/shaft.svg',
    info: 'Transmits torque; check journals, runout, keyways.'
  },

  gear: {
    label: 'Gear',
    img: 'img/gear.svg',
    info: 'Check tooth wear, pitting and backlash.'
  },

  bearing: {
    label: 'Bearing',
    img: 'img/bearing.svg',
    info: 'Check noise, heat and clearance.'
  },

  bolt: {
    label: 'Bolt',
    img: 'img/bolt.svg',
    info: 'Check thread damage, stretch and torque.'
  },

  spring: {
    label: 'Spring',
    img: 'img/spring.svg',
    info: 'Check free length, load and fatigue cracks.'
  }
};

const ACOL = {
  REPLACE: '#ff3b30',
  REPAIR: '#ff6a00',
  MONITOR: '#ffc400',
  OK: '#2ecc71'
};

const $ = s => document.querySelector(s);

const esc = s =>
  String(s ?? '').replace(
    /[&<>"]/g,
    c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;'
    }[c])
  );

const money = n =>
  '₹' + Math.round(n || 0).toLocaleString('en-IN');

const late = m =>
  m.nextInspection &&
  new Date(m.nextInspection) <
    new Date(new Date().toDateString());


/* =========================================================
   AUTH
   ========================================================= */

const TOKEN = () =>
  localStorage.getItem('mc_token') || '';

const AUTH_PAGE =
  /\/(login|register)(\.html)?$/.test(
    location.pathname
  );

if (!AUTH_PAGE && !TOKEN()) {
  location.replace('login.html');
}

if (AUTH_PAGE && TOKEN()) {
  location.replace('index.html');
}

const tk = u =>
  u +
  (u.includes('?') ? '&' : '?') +
  'token=' +
  encodeURIComponent(TOKEN());


function logout() {

  fetch('/api/auth/logout', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + TOKEN()
    }
  })
    .catch(() => {})
    .finally(() => {

      localStorage.removeItem('mc_token');
      localStorage.removeItem('mc_shop');

      location.href = 'login.html';
    });
}


async function api(url, opts = {}) {

  opts.headers = {
    ...(opts.headers || {}),
    Authorization: 'Bearer ' + TOKEN()
  };

  const r = await fetch(url, opts);

  if (r.status === 401) {

    localStorage.removeItem('mc_token');

    location.href = 'login.html';

    throw new Error('Please log in');
  }

  if (!r.ok) {
    throw new Error(
      'Request failed (' + r.status + ')'
    );
  }

  return r.json().catch(() => null);
}


async function authSubmit(kind) {

  const f = $('#af');
  const err = $('#err');

  err.textContent = '';

  const body =
    kind === 'login'
      ? {
          email: f.email.value,
          password: f.password.value
        }
      : {
          shopName: f.shopName.value,
          ownerName: f.ownerName.value,
          email: f.email.value,
          password: f.password.value
        };

  if (
    kind === 'register' &&
    f.password.value.length < 6
  ) {

    err.textContent =
      'Password must be at least 6 characters.';

    return;
  }

  $('#sub').disabled = true;

  try {

    const r = await fetch(
      '/api/auth/' + kind,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      }
    );

    const d =
      await r.json().catch(() => ({}));

    if (!r.ok) {

      throw new Error(
        r.status === 400
          ? 'Please check the details you entered.'
          : d.message ||
            'Something went wrong'
      );
    }

    localStorage.setItem(
      'mc_token',
      d.token
    );

    localStorage.setItem(
      'mc_shop',
      d.shopName
    );

    location.href = 'index.html';

  } catch (e) {

    err.textContent = e.message;

    $('#sub').disabled = false;
  }
}


const jsonOpts = (method, body) => ({
  method,
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(body)
});


/* =========================================================
   SMALL CHART HELPERS
   ========================================================= */

const hcol = s =>
  s >= 75
    ? '#2ecc71'
    : s >= 50
      ? '#ffc400'
      : s >= 30
        ? '#ff6a00'
        : '#ff3b30';


const healthBar = s =>
  `<div class="hcell">
    <div class="hb">
      <i style="width:${s}%;background:${hcol(s)}"></i>
    </div>
    <small>${s}</small>
  </div>`;


function donut(obj) {

  const t =
    Object.values(obj).reduce(
      (a, b) => a + b,
      0
    ) || 1;

  const R = 54;
  const C = 2 * Math.PI * R;

  let off = 0;

  const seg =
    Object.entries(obj)
      .map(([k, v]) => {

        const l = v / t * C;

        const s =
          `<circle
            r="${R}"
            cx="70"
            cy="70"
            fill="none"
            stroke="${ACOL[k]}"
            stroke-width="22"
            stroke-dasharray="${l} ${C - l}"
            stroke-dashoffset="${-off}"
            transform="rotate(-90 70 70)"
          />`;

        off += l;

        return s;

      })
      .join('');

  return `
    <div class="donut">

      <svg viewBox="0 0 140 140">

        ${seg}

        <text
          x="70"
          y="77"
          text-anchor="middle"
          fill="#fff"
          font-size="26"
          font-weight="700"
        >
          ${t}
        </text>

      </svg>

      <ul>
        ${
          Object.entries(obj)
            .map(
              ([k, v]) =>
                `<li>
                  <i style="background:${ACOL[k]}"></i>
                  ${k}
                  <b>${v}</b>
                </li>`
            )
            .join('')
        }
      </ul>

    </div>
  `;
}


const bars = obj =>
  Object.entries(obj)
    .map(([k, v]) => {

      const s = Math.round(v);

      return `
        <div class="brow">

          <span>
            ${esc(PARTS[k]?.label || k)}
          </span>

          <div class="hb">
            <i
              style="
                width:${s}%;
                background:${hcol(s)}
              "
            ></i>
          </div>

          <b>${s}</b>

        </div>
      `;

    })
    .join('');


function spark(pts) {

  if (pts.length < 2) {
    return '<p class="mut">Not enough history yet.</p>';
  }

  const W = 320;
  const H = 90;
  const n = pts.length;

  const y = w =>
    H -
    10 -
    (w / 100) *
      (H - 20);

  const xy =
    pts.map(
      (p, i) => [
        10 +
          i *
            (W - 20) /
            (n - 1),

        y(p.wearPercent)
      ]
    );

  return `
    <svg
      viewBox="0 0 ${W} ${H}"
      class="spark"
    >

      <line
        x1="10"
        x2="${W - 10}"
        y1="${y(70)}"
        y2="${y(70)}"
        stroke="#ff3b30"
        stroke-dasharray="4"
      />

      <text
        x="12"
        y="${y(70) - 4}"
        fill="#ff3b30"
        font-size="9"
      >
        70% wear limit
      </text>

      <polyline
        fill="none"
        stroke="#ff6a00"
        stroke-width="3"
        points="${xy
          .map(a => a.join(','))
          .join(' ')}"
      />

      ${
        xy
          .map(
            a =>
              `<circle
                cx="${a[0]}"
                cy="${a[1]}"
                r="4"
                fill="#ff6a00"
              />`
          )
          .join('')
      }

    </svg>
  `;
}


const forecast = d =>
  d == null
    ? 'Not enough history to forecast yet.'
    : d === 0
      ? 'Wear limit (70%) already reached.'
      : `At the current wear rate this part reaches the 70% wear limit in about ${d} day${d > 1 ? 's' : ''}.`;


/* =========================================================
   AI ADVISOR
   ========================================================= */

async function askAI(id, el) {

  el.classList.remove('hidden');

  el.innerHTML =
    '<span class="mut">Analysing...</span>';

  try {

    const r =
      await api(
        `${API}/${id}/ai-advice`,
        {
          method: 'POST'
        }
      );

    el.innerHTML = `
      <b>AI Advisor</b>

      <span class="badge">
        ${esc(r.source)}
      </span>

      <pre>
        ${esc(r.text)}
      </pre>
    `;

  } catch (e) {

    el.textContent = e.message;
  }
}


/* =========================================================
   DASHBOARD
   ========================================================= */

async function initHome() {

  $('#parts').innerHTML =
    Object.entries(PARTS)
      .map(
        ([k, p]) =>
          `<a
            class="card"
            href="form.html?part=${k}"
          >

            <img
              src="${p.img}"
              alt="${p.label}"
            >

            <div class="b">

              <h3>${p.label}</h3>

              <p>
                ${p.info}
              </p>

            </div>

          </a>`
      )
      .join('');

  try {

    const d =
      await api('/api/dashboard');

    const a =
      d.byAction || {};

    $('#kpis').innerHTML =
      [
        [
          'Parts inspected',
          d.total,
          ''
        ],

        [
          'Average health',
          d.avgHealth + '/100',
          d.avgHealth >= 70
            ? 'green'
            : ''
        ],

        [
          'Need replacement',
          a.REPLACE || 0,
          'red'
        ],

        [
          'Cost at risk',
          money(d.valueAtRisk),
          'red'
        ],

        [
          'Inspections overdue',
          d.overdue,
          d.overdue
            ? 'red'
            : 'green'
        ],

        [
          'Healthy',
          a.OK || 0,
          'green'
        ]

      ]
        .map(
          ([l, v, c]) =>
            `<div class="kpi ${c}">
              <b>${v}</b>
              <span>${l}</span>
            </div>`
        )
        .join('');

    $('#donut').innerHTML =
      donut(a);

    $('#bars').innerHTML =
      bars(
        d.healthByType || {}
      );

    $('#alerts').innerHTML =
      d.attention.length
        ? d.attention
            .map(
              m =>
                `<div class="alert">

                  <div>

                    <b>
                      ${esc(m.partName)}
                    </b>

                    <span class="mut">
                      ${
                        esc(
                          PARTS[
                            m.partType
                          ]?.label || ''
                        )
                      }
                      -
                      health
                      ${m.healthScore}
                    </span>

                  </div>

                  <div>

                    <span
                      class="tag ${m.severity}"
                    >
                      ${m.action}
                    </span>

                    <a
                      class="btn sm alt"
                      href="records.html?open=${m.id}"
                    >
                      Open
                    </a>

                    <a
                      class="btn sm"
                      href="suppliers.html?part=${m.partType}&name=${encodeURIComponent(m.partName)}"
                    >
                      Suppliers
                    </a>

                  </div>

                </div>`
            )
            .join('')

        : '<p class="mut">Nothing needs urgent attention.</p>';

  } catch (e) {

    $('#kpis').innerHTML =
      '<p class="mut">Start the backend to see live data.</p>';
  }
}


/* =========================================================
   FORM
   ========================================================= */

async function initForm() {

  const q =
    new URLSearchParams(
      location.search
    );

  const id = q.get('id');

  let m = {
    partType:
      q.get('part') || 'shaft',

    quantity: 1,

    wearPercent: 0,

    corrosion: 'None',

    operatingHours: 0,

    lastInspection:
      new Date()
        .toISOString()
        .slice(0, 10)
  };

  if (id) {
    m = await api(
      `${API}/${id}`
    );
  }

  const p =
    PARTS[m.partType] ||
    PARTS.shaft;

  const f = $('#f');

  $('#partImg').src =
    p.img;

  $('#title').textContent =
    (id ? 'Edit ' : 'Inspect ') +
    p.label;

  $('#info').textContent =
    p.info;

  f.partName.value =
    m.partName || '';

  f.materialGrade.value =
    m.materialGrade || '';

  f.quantity.value =
    m.quantity;

  f.hardnessHrc.value =
    m.hardnessHrc ?? '';

  f.unitCost.value =
    m.unitCost ?? '';

  f.wearPercent.value =
    m.wearPercent;

  f.corrosion.value =
    m.corrosion;

  f.operatingHours.value =
    m.operatingHours;

  f.lastInspection.value =
    m.lastInspection || '';

  f.crackDetected.checked =
    !!m.crackDetected;

  f.notes.value =
    m.notes || '';

  $('#wv').textContent =
    f.wearPercent.value + '%';

  f.wearPercent.oninput =
    () => {
      $('#wv').textContent =
        f.wearPercent.value + '%';
    };

  f.onsubmit =
    async e => {

      e.preventDefault();

      const num = v =>
        v === ''
          ? null
          : +v;

      const body = {

        partType:
          m.partType,

        partName:
          f.partName.value,

        materialGrade:
          f.materialGrade.value,

        quantity:
          +f.quantity.value,

        hardnessHrc:
          num(f.hardnessHrc.value),

        unitCost:
          num(f.unitCost.value),

        wearPercent:
          +f.wearPercent.value,

        corrosion:
          f.corrosion.value,

        crackDetected:
          f.crackDetected.checked,

        operatingHours:
          +f.operatingHours.value,

        lastInspection:
          f.lastInspection.value ||
          null,

        notes:
          f.notes.value
      };

      try {

        showResult(
          await api(
            id
              ? `${API}/${id}`
              : API,

            jsonOpts(
              id
                ? 'PUT'
                : 'POST',

              body
            )
          )
        );

      } catch (err) {

        alert(err.message);
      }
    };
}


function showResult(m) {

  const r = $('#result');

  r.classList.remove('hidden');

  r.innerHTML = `

    <h3>

      Recommendation:

      <span class="tag ${m.severity}">
        ${m.action}
      </span>

      <span class="tag ${m.severity}">
        ${m.severity}
      </span>

    </h3>

    <div class="rkpi">

      <div>
        <b>${m.healthScore}/100</b>
        <small>Health score</small>
      </div>

      <div>
        <b>${m.remainingLifeHours} h</b>
        <small>Est. remaining life</small>
      </div>

      <div>
        <b>${money(m.estimatedCost)}</b>
        <small>Est. cost</small>
      </div>

      <div>
        <b>${m.nextInspection || '-'}</b>
        <small>Next inspection</small>
      </div>

    </div>

    <pre>
      ${esc(m.recommendation)}
    </pre>

    <div class="actions">

      <button
        class="btn"
        id="aiBtn"
      >
        Ask AI Advisor
      </button>

      <a
        class="btn alt"
        href="report.html?id=${m.id}"
        target="_blank"
      >
        Print report
      </a>

      <a
        class="btn alt"
        href="suppliers.html?part=${m.partType}&name=${encodeURIComponent(m.partName)}"
      >
        Find nearby suppliers
      </a>

      <a
        class="btn alt"
        href="${tk(API + '/' + m.id + '/export')}"
      >
        Download Excel
      </a>

      <a
        class="btn alt"
        href="form.html?id=${m.id}"
      >
        Edit again
      </a>

      <a
        class="btn alt"
        href="records.html"
      >
        All records
      </a>

    </div>

    <div
      id="ai"
      class="ai hidden"
    ></div>
  `;

  $('#aiBtn').onclick =
    () =>
      askAI(
        m.id,
        $('#ai')
      );

  r.scrollIntoView({
    behavior: 'smooth'
  });
}


/* =========================================================
   RECORDS
   ========================================================= */

let ALL = [];


async function initRecords() {

  ALL =
    await api(API);

  $('#dlAll').href =
    tk('/api/materials/export');

  $('#filter').onchange =
    $('#status').onchange =
      $('#search').oninput =
        renderRecords;

  renderRecords();

  const open =
    new URLSearchParams(
      location.search
    ).get('open');

  if (open) {
    viewDetail(+open);
  }
}


function renderRecords() {

  const t =
    $('#filter').value;

  const st =
    $('#status').value;

  const s =
    $('#search').value.toLowerCase();

  const rows =
    ALL
      .filter(
        m =>
          (!t ||
            m.partType === t) &&

          (!st ||
            m.action === st) &&

          (!s ||
            (
              m.partName +
              ' ' +
              (m.materialGrade || '')
            )
              .toLowerCase()
              .includes(s))
      )
      .sort(
        (a, b) =>
          (a.healthScore ?? 0) -
          (b.healthScore ?? 0)
      );

  $('#rows').innerHTML =
    rows.length
      ? rows
          .map(
            m =>
              `<tr>

                <td>${m.id}</td>

                <td>
                  ${esc(
                    PARTS[
                      m.partType
                    ]?.label ||
                    m.partType
                  )}
                </td>

                <td>
                  ${esc(m.partName)}
                </td>

                <td>
                  ${esc(
                    m.materialGrade
                  )}
                </td>

                <td>
                  ${healthBar(
                    m.healthScore ?? 0
                  )}
                </td>

                <td>
                  ${m.wearPercent}%
                </td>

                <td
                  class="${
                    late(m)
                      ? 'late'
                      : ''
                  }"
                >
                  ${m.nextInspection || '-'}

                  ${
                    late(m)
                      ? ' (overdue)'
                      : ''
                  }

                </td>

                <td>
                  <span
                    class="tag ${m.severity}"
                  >
                    ${m.action}
                  </span>
                </td>

                <td
                  style="white-space:nowrap"
                >

                  <button
                    class="btn sm alt"
                    onclick="viewDetail(${m.id})"
                  >
                    View
                  </button>

                  <a
                    class="btn sm alt"
                    href="form.html?id=${m.id}"
                  >
                    Edit
                  </a>

                  <a
                    class="btn sm alt"
                    href="${tk(API + '/' + m.id + '/export')}"
                  >
                    Excel
                  </a>

                  <button
                    class="btn sm del"
                    onclick="del(${m.id})"
                  >
                    Delete
                  </button>

                </td>

              </tr>`
          )
          .join('')

      : `
        <tr>
          <td
            colspan="9"
            class="empty"
          >
            No records match.
          </td>
        </tr>
      `;
}


async function viewDetail(id) {

  const m =
    ALL.find(
      x => x.id === id
    );

  if (!m) return;

  const d =
    $('#detail');

  d.classList.remove(
    'hidden'
  );

  d.innerHTML = `

    <h3>

      ${esc(m.partName)}

      <span
        class="tag ${m.severity}"
      >
        ${m.action}
      </span>

    </h3>

    <div class="rkpi">

      <div>
        <b>${m.healthScore}/100</b>
        <small>Health</small>
      </div>

      <div>
        <b>${m.remainingLifeHours} h</b>
        <small>Remaining life</small>
      </div>

      <div>
        <b>${money(m.estimatedCost)}</b>
        <small>Est. cost</small>
      </div>

      <div>
        <b>${m.nextInspection || '-'}</b>
        <small>Next inspection</small>
      </div>

    </div>

    <pre>
      ${esc(m.recommendation)}
    </pre>

    <h4>
      Wear trend
    </h4>

    <div
      id="hist"
      class="mut"
    >
      Loading...
    </div>

    <div class="actions">

      <button
        class="btn"
        id="aiBtn"
      >
        Ask AI Advisor
      </button>

      <a
        class="btn alt"
        href="report.html?id=${m.id}"
        target="_blank"
      >
        Print report
      </a>

      <a
        class="btn alt"
        href="suppliers.html?part=${m.partType}&name=${encodeURIComponent(m.partName)}"
      >
        Find nearby suppliers
      </a>

    </div>

    <div
      id="ai"
      class="ai hidden"
    ></div>
  `;

  $('#aiBtn').onclick =
    () =>
      askAI(
        id,
        $('#ai')
      );

  d.scrollIntoView({
    behavior: 'smooth'
  });

  try {

    const h =
      await api(
        `${API}/${id}/history`
      );

    $('#hist').innerHTML =
      spark(h.points) +
      `<p style="margin-top:8px">
        ${forecast(
          h.daysToLimit
        )}
      </p>`;

  } catch (e) {

    $('#hist').textContent =
      'History unavailable.';
  }
}


async function del(id) {

  if (
    !confirm(
      'Delete this record?'
    )
  ) {
    return;
  }

  await api(
    `${API}/${id}`,
    {
      method: 'DELETE'
    }
  );

  ALL =
    ALL.filter(
      m => m.id !== id
    );

  renderRecords();

  $('#detail')
    .classList
    .add('hidden');
}


/* =========================================================
   PRINTABLE REPORT
   ========================================================= */

async function initReport() {

  const id =
    new URLSearchParams(
      location.search
    ).get('id');

  const m =
    await api(
      `${API}/${id}`
    );

  const h =
    await api(
      `${API}/${id}/history`
    );

  $('#rep').innerHTML = `

    <div class="panel">

      <h2>
        Inspection Report -
        ${esc(m.partName)}
      </h2>

      <p class="mut">
        Generated
        ${new Date().toLocaleString()}
        |
        Report #${m.id}
      </p>

      <div class="rkpi">

        <div>
          <b>
            ${esc(
              PARTS[
                m.partType
              ]?.label
            )}
          </b>
          <small>Part type</small>
        </div>

        <div>
          <b>
            ${esc(
              m.materialGrade ||
              '-'
            )}
          </b>
          <small>Material</small>
        </div>

        <div>
          <b>${m.quantity}</b>
          <small>Quantity</small>
        </div>

        <div>
          <b>${m.wearPercent}%</b>
          <small>Wear</small>
        </div>

        <div>
          <b>${esc(m.corrosion)}</b>
          <small>Corrosion</small>
        </div>

        <div>
          <b>
            ${m.crackDetected
              ? 'Yes'
              : 'No'}
          </b>
          <small>Crack</small>
        </div>

        <div>
          <b>
            ${m.hardnessHrc ?? '-'}
          </b>
          <small>Hardness HRC</small>
        </div>

        <div>
          <b>
            ${m.operatingHours} h
          </b>
          <small>Operating hours</small>
        </div>

      </div>

      <h3>

        Verdict:

        <span
          class="tag ${m.severity}"
        >
          ${m.action}
        </span>

        Health
        ${m.healthScore}/100

      </h3>

      <pre>
        ${esc(m.recommendation)}
      </pre>

      <p>

        Next inspection:
        <b>
          ${m.nextInspection || '-'}
        </b>

        |

        Estimated cost:
        <b>
          ${money(m.estimatedCost)}
        </b>

      </p>

      <h4>
        Wear trend
      </h4>

      ${spark(h.points)}

      <p>
        ${forecast(
          h.daysToLimit
        )}
      </p>

      <p class="mut">
        Notes:
        ${esc(
          m.notes || 'None'
        )}
      </p>

    </div>

    <button
      class="btn noprint"
      onclick="window.print()"
    >
      Print / Save as PDF
    </button>
  `;
}


/* =========================================================
   NEARBY SUPPLIERS
   Geoapify + Leaflet
   ========================================================= */

/*
 * These keywords are still used for:
 *
 * 1. Selecting the correct part from URL
 * 2. Buying tips
 *
 * They are NOT sent to Overpass anymore.
 */

const KW = {

  shaft:
    'steel|metal|forg|engineering|machine|lathe',

  gear:
    'gear|transmission|engineering|machine|drive',

  bearing:
    'bearing|skf|ntn|timken|nbc|fag',

  bolt:
    'fastener|bolt|nut|hardware|screw',

  spring:
    'spring|engineering|wire'
};


const TIPS = {

  shaft:
    'Carry the shaft diameter, length and grade (EN8 / EN24). Ask for ground and straightened bar stock.',

  gear:
    'Carry module, tooth count, pressure angle and bore size. Ask for the heat-treated hardness (HRC).',

  bearing:
    'Note the bearing number (e.g. 6206) and seal type. Buy from authorised dealers to avoid counterfeits.',

  bolt:
    'Note size, pitch and property class (8.8 / 10.9). Ask for a test certificate on critical joints.',

  spring:
    'Carry wire diameter, free length and load. A local spring maker can coil one from your sample.'
};


let MAP;
let LAYER;
let PINS = [];
let LAST = null;
let ITEMS = [];
let ORIGIN = null;


const status =
  t => {
    const el =
      $('#status');

    if (el) {
      el.textContent = t;
    }
  };


const km =
  (a, b, c, d) => {

    const r =
      x =>
        x *
        Math.PI /
        180;

    const h =
      Math.sin(
        r(c - a) / 2
      ) ** 2 +

      Math.cos(r(a)) *
      Math.cos(r(c)) *
      Math.sin(
        r(d - b) / 2
      ) ** 2;

    return (
      12742 *
      Math.asin(
        Math.sqrt(h)
      )
    );
  };


/* =========================================================
   MAHARASHTRA BOUNDARY
   ========================================================= */

const MH = {

  latMin: 15.6,
  latMax: 22.1,

  lonMin: 72.6,
  lonMax: 80.9
};


const MH_BOUNDS = [
  [
    MH.latMin,
    MH.lonMin
  ],

  [
    MH.latMax,
    MH.lonMax
  ]
];


const inMH =
  (la, lo) =>
    la >= MH.latMin &&
    la <= MH.latMax &&
    lo >= MH.lonMin &&
    lo <= MH.lonMax;


const clampMH =
  (la, lo) => [

    Math.min(
      Math.max(
        la,
        MH.latMin
      ),
      MH.latMax
    ),

    Math.min(
      Math.max(
        lo,
        MH.lonMin
      ),
      MH.lonMax
    )
  ];


/* =========================================================
   SUPPLIER PAGE INITIALIZATION
   ========================================================= */

function initSuppliers() {

  const q =
    new URLSearchParams(
      location.search
    );

  /*
   * Populate part dropdown.
   */

  $('#part').innerHTML =
    Object.entries(PARTS)
      .map(
        ([k, p]) =>
          `<option value="${k}">
            ${p.label}
          </option>`
      )
      .join('');


  /*
   * Select part from URL.
   *
   * Example:
   * suppliers.html?part=shaft
   */

  if (
    KW[q.get('part')]
  ) {
    $('#part').value =
      q.get('part');
  }


  /*
   * Show part name from inspection page.
   */

  if (q.get('name')) {

    $('#ctx').textContent =
      'Sourcing a replacement for: ' +
      q.get('name');
  }


  /*
   * Buying tip.
   */

  const tip = () => {

    $('#tip').innerHTML =
      '<b>Buying tip:</b> ' +
      TIPS[
        $('#part').value
      ];
  };


  tip();


  /*
   * Initial supplier list.
   */

  $('#list').innerHTML =
    '<p class="empty">Search to see suppliers here.</p>';


  /* =======================================================
     LEAFLET MAP
     ======================================================= */

  if (window.L) {

    MAP =
      L.map(
        'map',
        {
          maxBounds:
            MH_BOUNDS,

          maxBoundsViscosity:
            0.8,

          minZoom:
            7
        }
      ).fitBounds(
        MH_BOUNDS
      );


    L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,

        attribution:
          '&copy; OpenStreetMap contributors'
      }
    ).addTo(MAP);


    LAYER =
      L.layerGroup()
        .addTo(MAP);

  } else {

    $('#map').innerHTML =
      '<p class="empty">The map needs an internet connection.</p>';
  }


  /* =======================================================
     USE MY LOCATION
     ======================================================= */

  $('#locate').onclick =
    () => {

      if (
        !navigator.geolocation
      ) {

        return status(
          'Location is not supported. Use the city search.'
        );
      }


      status(
        'Getting your location...'
      );


      navigator.geolocation.getCurrentPosition(

        async p => {

          let {
            latitude: la,
            longitude: lo
          } = p.coords;

          let label =
            'your location';


          /*
           * Keep map inside Maharashtra.
           */

          if (
            !inMH(la, lo)
          ) {

            [
              la,
              lo
            ] =
              clampMH(
                la,
                lo
              );

            label =
              'your location (outside Maharashtra - showing nearest area)';
          }


          /*
           * We need a city because the
           * Spring Boot backend searches:
           *
           * /api/suppliers/search
           *
           * with city.
           *
           * So use reverse geocoding to find
           * the city from the user's location.
           */

          try {

            status(
              'Finding your city...'
            );


            const reverseUrl =
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${la}&lon=${lo}&zoom=10&addressdetails=1`;


            const reverseResponse =
              await fetch(
                reverseUrl
              );


            const reverseData =
              await reverseResponse.json();


            const cityName =
              reverseData.address?.city ||
              reverseData.address?.town ||
              reverseData.address?.municipality ||
              reverseData.address?.district ||
              'Pune';


            $('#city').value =
              cityName;


            searchNear(
              la,
              lo,
              cityName
            );

          } catch (error) {

            console.error(
              'Reverse geocoding error:',
              error
            );


            /*
             * If reverse geocoding fails,
             * don't send an empty city.
             *
             * User can manually enter a city.
             */

            status(
              'Could not detect your city. Please type a Maharashtra city.'
            );
          }

        },

        () => {

          status(
            'Location blocked. Type a Maharashtra city and press Search.'
          );
        },

        {
          timeout: 10000
        }
      );
    };


  /* =======================================================
     CITY SEARCH
     ======================================================= */

  $('#cityBtn').onclick =
    async () => {

      const c =
        $('#city').value.trim();


      if (!c) {
        return;
      }


      status(
        'Finding ' +
        c +
        ' in Maharashtra...'
      );


      try {

        /*
         * Nominatim is used ONLY to find
         * the city's coordinates.
         *
         * Supplier data comes from Geoapify.
         */

        const term =
          /maharashtra/i.test(c)
            ? c
            : c +
              ', Maharashtra, India';


        const vb =
          `${MH.lonMin},${MH.latMax},${MH.lonMax},${MH.latMin}`;


        const url =
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&viewbox=${vb}&bounded=1&q=${encodeURIComponent(term)}`;


        const response =
          await fetch(url);


        const results =
          await response.json();


        if (!results.length) {

          return status(
            'That place was not found inside Maharashtra. Try a nearby city name.'
          );
        }


        const cityName =
          results[0]
            .display_name
            .split(',')[0]
            .trim();


        /*
         * Keep the normalized city in input.
         */

        $('#city').value =
          cityName;


        searchNear(
          +results[0].lat,
          +results[0].lon,
          cityName
        );

      } catch (e) {

        console.error(
          'City search error:',
          e
        );

        status(
          'City search failed. Check your internet connection.'
        );
      }
    };


  /*
   * Press Enter in city box.
   */

  $('#city').onkeydown =
    e => {

      if (
        e.key === 'Enter'
      ) {
        $('#cityBtn').click();
      }
    };


  /*
   * Changing part or radius
   * searches again if we already
   * have a search location.
   */

  $('#part').onchange =
    $('#radius').onchange =
      () => {

        tip();

        if (LAST) {
          searchNear(
            ...LAST
          );
        }
      };


  /*
   * Supplier list click.
   */

  $('#list').onclick =
    e => {

      const el =
        e.target.closest(
          '.sup'
        );


      if (
        !el ||
        e.target.closest('a')
      ) {
        return;
      }


      selectSupplier(
        +el.dataset.i
      );
    };


  /*
   * Saved suppliers.
   */

  $('#savedBtn').onclick =
    showSaved;
}


/* =========================================================
   SEARCH SUPPLIERS
   Geoapify is called by Spring Boot.
   ========================================================= */

async function searchNear(
  lat,
  lon,
  label
) {

  LAST = [
    lat,
    lon,
    label
  ];

  ORIGIN = {
    lat,
    lon,
    label
  };


  $('#selected')
    .classList
    .add('hidden');


  const part =
    $('#part').value;


  const city =
    $('#city').value.trim();


  const radius =
    Number(
      $('#radius').value || 10
    );


  /*
   * Backend requires city.
   */

  if (!city) {

    status(
      'Please enter a Maharashtra city.'
    );

    $('#list').innerHTML = `
      <p class="empty">
        Enter a Maharashtra city
        and press Search.
      </p>
    `;

    return;
  }


  status(
    `Searching for ${PARTS[part].label.toLowerCase()} suppliers near ${city}...`
  );


  $('#list').innerHTML = `
    <p class="empty">
      Searching suppliers...
    </p>
  `;


  /* =======================================================
     UPDATE MAP
     ======================================================= */

  if (MAP) {

  MAP.setView(
    [
      lat,
      lon
    ],
    radius <= 10
      ? 12
      : radius <= 25
        ? 10
        : radius <= 50
          ? 9
          : 8
  );

  LAYER.clearLayers();
    PINS = [];


    /*
     * Search location marker.
     */

    L.circleMarker(
      [
        lat,
        lon
      ],
      {
        radius: 8,
        color: '#fff',
        fillColor: '#3b82f6',
        fillOpacity: 1,
        weight: 2
      }
    )
      .addTo(LAYER)
      .bindPopup(
        'Search location: ' +
        esc(label)
      );
  }


  /* =======================================================
     CALL SPRING BOOT
     ======================================================= */

  try {

    const params =
      new URLSearchParams();


    params.set(
      'part',
      part
    );


    params.set(
      'city',
      city
    );


    params.set(
      'radius',
      radius
    );


    /*
     * IMPORTANT:
     *
     * Browser does NOT call Geoapify directly.
     *
     * Browser calls:
     *
     * /api/suppliers/search
     *
     * Spring Boot then calls Geoapify.
     */

    const response =
      await api(
        `/api/suppliers/search?${params.toString()}`
      );


    /*
     * Geoapify returns:
     *
     * {
     *   type: "FeatureCollection",
     *   features: [...]
     * }
     */

    const features =
      response?.features || [];


    ITEMS =
      features

        .map(
          feature => {

            const p =
              feature.properties ||
              {};


            const coordinates =
              feature.geometry?.coordinates ||
              [];


            const supplierLat =
              p.lat ??
              coordinates[1];


            const supplierLon =
              p.lon ??
              coordinates[0];


            if (
              supplierLat == null ||
              supplierLon == null
            ) {
              return null;
            }


            /*
             * Geoapify distance is normally
             * returned in metres.
             *
             * Convert to kilometres.
             */

            const distance =
              p.distance != null
                ? Number(
                    p.distance
                  ) / 1000
                : km(
                    lat,
                    lon,
                    supplierLat,
                    supplierLon
                  );


            /*
             * Build complete address.
             */

            const address =
              p.formatted ||
              [
                p.housenumber,
                p.street,
                p.suburb,
                p.city,
                p.state,
                p.postcode
              ]
                .filter(Boolean)
                .join(', ');


            const supplier = {

              id:
                p.place_id ||
                '',


              name:
                p.name ||
                'Engineering / Hardware Supplier',


              /*
               * New address property.
               */

              address:
                address ||
                'Address not available',


              /*
               * Keep addr too because
               * your existing saved/selected
               * supplier code uses addr.
               */

              addr:
                address ||
                'Address not available',


              la:
                Number(
                  supplierLat
                ),


              lo:
                Number(
                  supplierLon
                ),


              d:
                distance,


              phone:
                p.phone ||
                p.contact?.phone ||
                '',


              website:
                p.website ||
                p.contact?.website ||
                '',


              /*
               * Existing code uses web.
               * Keep both.
               */

              web:
                p.website ||
                p.contact?.website ||
                '',


              city:
                p.city ||
                city,


              state:
                p.state ||
                'Maharashtra',


              pincode:
                p.postcode ||
                '',


              type:
                p.categories?.length
                  ? p.categories[
                      p.categories.length - 1
                    ]
                  : 'supplier',


              match:
                true
            };


            return supplier;
          }
        )


        /*
         * Remove invalid suppliers.
         */

        .filter(
          supplier =>
            supplier &&
            supplier.la != null &&
            supplier.lo != null
        )


        /*
         * Keep results inside Maharashtra.
         */

        .filter(
          supplier =>
            inMH(
              supplier.la,
              supplier.lo
            )
        )


        /*
         * Sort nearest first.
         */

        .sort(
          (a, b) =>
            a.d - b.d
        );


    /*
     * Display suppliers.
     */

    renderSuppliers(
      ITEMS
    );

  } catch (error) {

    console.error(
      'Supplier search error:',
      error
    );


    status(
      'Unable to load suppliers.'
    );


    $('#list').innerHTML = `
      <p class="empty">

        Supplier search failed.<br><br>

        Check that Spring Boot is running
        and Geoapify is configured correctly.

      </p>
    `;
  }
}


/* =========================================================
   RENDER SUPPLIERS
   ========================================================= */

function renderSuppliers(
  suppliers
) {

  ITEMS = suppliers;


  /* =======================================================
     NO RESULTS
     ======================================================= */

 if (!ITEMS.length) {

  status(
    `No suppliers found within ${radius} km of ${ORIGIN.label}.`
  );

  $('#list').innerHTML = `
    <p class="empty">

      No suppliers found within
      <b>${radius} km</b> of
      ${esc(ORIGIN.label)}.<br><br>

      Try:<br>

      • selecting a larger radius<br>

      • searching another Maharashtra city<br>

      • selecting another part

    </p>
  `;

  return;
}

  status(
    `${ITEMS.length} supplier${
      ITEMS.length === 1
        ? ''
        : 's'
    } found.`
  );


  /* =======================================================
     CLEAR OLD MAP MARKERS
     ======================================================= */

  if (MAP) {

    LAYER.clearLayers();

    PINS = [];


    /*
     * Search location marker.
     */

    if (ORIGIN) {

      L.circleMarker(
        [
          ORIGIN.lat,
          ORIGIN.lon
        ],
        {
          radius: 8,
          color: '#fff',
          fillColor: '#3b82f6',
          fillOpacity: 1,
          weight: 2
        }
      )
        .addTo(LAYER)
        .bindPopup(
          'Search location: ' +
          esc(ORIGIN.label)
        );
    }
  }


  /* =======================================================
     SUPPLIER MARKER ICON
     ======================================================= */

  const icon =
    window.L
      ? L.divIcon({

          className:
            'pin',

          html:
            '<span></span>',

          iconSize:
            [
              22,
              22
            ],

          iconAnchor:
            [
              11,
              22
            ]

        })
      : null;


  /* =======================================================
     ADD SUPPLIER MARKERS
     ======================================================= */

  if (MAP) {

    ITEMS.forEach(
      (supplier, index) => {

        PINS[index] =
          L.marker(
            [
              supplier.la,
              supplier.lo
            ],
            {
              icon
            }
          )

            .addTo(
              LAYER
            )

            .bindPopup(
              `
                <div
                  style="
                    min-width:220px;
                  "
                >

                  <b>
                    ${esc(
                      supplier.name
                    )}
                  </b>

                  <br><br>

                  <span>
                    📍
                    ${esc(
                      supplier.address
                    )}
                  </span>

                  <br><br>

                  <span>
                    ${supplier.d.toFixed(1)}
                    km away
                  </span>

                </div>
              `
            )

            .on(
              'click',
              () =>
                selectSupplier(
                  index
                )
            );
      }
    );
  }


  /* =======================================================
     SUPPLIER CARDS
     ======================================================= */

  $('#list').innerHTML =
    ITEMS
      .map(
        (supplier, index) => {

          const directions =
            `https://www.google.com/maps/dir/?api=1&destination=${supplier.la},${supplier.lo}`;


          return `
            <div
              class="sup"
              data-i="${index}"
            >

              <div>

                <b>
                  ${esc(
                    supplier.name
                  )}
                </b>

                <span class="badge">
                  Supplier
                </span>


                <div
                  class="mut"
                  style="
                    margin-top:5px;
                  "
                >
                  📍
                  ${supplier.d.toFixed(1)}
                  km away
                </div>


                <div
                  class="supplier-address"
                  style="
                    display:flex;
                    gap:8px;
                    margin-top:8px;
                  "
                >

                  <span>
                    📍
                  </span>

                  <span
                    class="address-text"
                  >
                    ${esc(
                      supplier.address
                    )}
                  </span>

                </div>


                ${
                  supplier.phone
                    ? `
                      <div
                        class="mut"
                        style="
                          margin-top:6px;
                        "
                      >

                        📞

                        ${esc(
                          supplier.phone
                        )}

                      </div>
                    `
                    : ''
                }

              </div>


              <div
                class="actions"
                onclick="
                  event.stopPropagation()
                "
              >

                ${
                  supplier.phone
                    ? `
                      <a
                        class="btn sm alt"
                        href="tel:${esc(
                          supplier.phone
                        )}"
                      >
                        Call
                      </a>
                    `
                    : ''
                }


                ${
                  supplier.website
                    ? `
                      <a
                        class="btn sm alt"
                        href="${esc(
                          supplier.website
                        )}"
                        target="_blank"
                        rel="noopener"
                      >
                        Website
                      </a>
                    `
                    : ''
                }


                <a
                  class="btn sm"
                  href="${directions}"
                  target="_blank"
                  rel="noopener"
                >
                  Directions
                </a>

              </div>

            </div>
          `;
        }
      )
      .join('');
}




/* =========================================================
   SELECTED SUPPLIER
   ========================================================= */

function selectSupplier(i) {

  const s =
    ITEMS[i];


  if (
    !s ||
    !ORIGIN
  ) {
    return;
  }


  /*
   * Remove previous active card.
   */

  document
    .querySelectorAll('.sup')
    .forEach(
      el =>
        el.classList.remove(
          'sup-active'
        )
    );


  /*
   * Highlight selected card.
   */

  const row =
    document.querySelector(
      `.sup[data-i="${i}"]`
    );


  if (row) {

    row.classList.add(
      'sup-active'
    );
  }


  /*
   * Move map to supplier.
   */

  if (
    MAP &&
    PINS[i]
  ) {

    MAP.setView(
      PINS[i].getLatLng(),
      14
    );

    PINS[i].openPopup();
  }


  /* =======================================================
     SELECTED SUPPLIER PANEL
     ======================================================= */

  const box =
    $('#selected');


  box.classList.remove(
    'hidden'
  );


  box.innerHTML = `

    <h3>

      ${esc(s.name)}

      ${
        s.match
          ? `
            <span class="badge">
              Best match
            </span>
          `
          : ''
      }

    </h3>


    <div class="rkpi">

      <div>

        <b>
          ${s.d.toFixed(1)} km
        </b>

        <small>
          From ${esc(
            ORIGIN.label
          )}
        </small>

      </div>


      <div>

        <b>
          ${esc(
            s.type
          )}
        </b>

        <small>
          Type
        </small>

      </div>


      <div>

        <b>
          ${esc(
            s.addr ||
            s.address ||
            'Not mapped'
          )}
        </b>

        <small>
          Address
        </small>

      </div>


      <div>

        <b>
          ${
            s.phone
              ? esc(
                  s.phone
                )
              : '-'
          }
        </b>

        <small>
          Phone
        </small>

      </div>

    </div>


    <div class="actions">

      ${
        s.phone
          ? `
            <a
              class="btn sm alt"
              href="tel:${esc(
                s.phone
              )}"
            >
              Call
            </a>
          `
          : ''
      }


      ${
        s.website ||
        s.web
          ? `
            <a
              class="btn sm alt"
              target="_blank"
              rel="noopener"
              href="${esc(
                s.website ||
                s.web
              )}"
            >
              Website
            </a>
          `
          : ''
      }


      <a
        class="btn sm"
        target="_blank"
        rel="noopener"
        href="https://www.google.com/maps/dir/?api=1&destination=${s.la},${s.lo}"
      >
        Directions
      </a>


      <button
        class="btn sm alt"
        id="saveSup"
      >
        Save this supplier
      </button>

    </div>


    <p
      id="saveMsg"
      class="mut"
      style="
        margin-top:8px;
      "
    ></p>
  `;


  $('#saveSup').onclick =
    () =>
      saveSupplier(s);


  box.scrollIntoView({
    behavior: 'smooth',
    block: 'nearest'
  });
}


/* =========================================================
   SAVED SUPPLIERS
   ========================================================= */

function showSaved() {

    const list =
        JSON.parse(
            localStorage.getItem(
                'mc_saved_suppliers'
            ) || '[]'
        );

    const box =
        $('#savedPanel');

    box.classList.remove(
        'hidden'
    );

    $('#selected')
        .classList
        .add('hidden');

    box.innerHTML =
        `<h3>Saved suppliers</h3>` +

        (
            list.length

                ? list
                    .map(
                        (s, i) =>
                            `
                            <div
                                class="sup"
                                style="
                                    margin-top:12px;
                                    padding:12px;
                                    border:1px solid rgba(255,255,255,.1);
                                    border-radius:8px;
                                "
                            >

                                <div>

                                    <b>
                                        ${esc(s.name)}
                                    </b>

                                    <div class="mut">

                                        ${esc(
                                            PARTS[
                                                s.part
                                            ]?.label ||
                                            s.part
                                        )}

                                        &middot;

                                        ${s.d.toFixed(1)}
                                        km from

                                        ${esc(
                                            s.origin
                                        )}

                                    </div>

                                    ${
                                        s.addr
                                            ? `
                                                <div
                                                    class="mut"
                                                    style="margin-top:5px;"
                                                >
                                                    ${esc(s.addr)}
                                                </div>
                                            `
                                            : ''
                                    }

                                    ${
                                        s.phone
                                            ? `
                                                <div
                                                    class="mut"
                                                    style="margin-top:5px;"
                                                >
                                                    ${esc(s.phone)}
                                                </div>
                                            `
                                            : ''
                                    }

                                </div>


                                <!-- BUTTONS -->

                                <div
                                    style="
                                        display:flex;
                                        gap:8px;
                                        flex-wrap:wrap;
                                        margin-top:10px;
                                    "
                                >

                                    ${
                                        s.phone
                                            ? `
                                                <a
                                                    class="btn sm"
                                                    href="tel:${esc(s.phone)}"
                                                >
                                                    Call
                                                </a>
                                            `
                                            : ''
                                    }


                                    ${
                                        s.la && s.lo
                                            ? `
                                                <a
                                                    class="btn sm alt"
                                                    target="_blank"
                                                    href="https://www.google.com/maps/dir/?api=1&destination=${s.la},${s.lo}"
                                                >
                                                    Directions
                                                </a>
                                            `
                                            : ''
                                    }


                                    <!-- DELETE BUTTON -->

                                    <button
                                        class="btn sm del"
                                        type="button"
                                        onclick="removeSaved(${i})"
                                    >
                                        Delete
                                    </button>

                                </div>

                            </div>
                            `
                    )
                    .join('')

                : `
                    <p class="mut">
                        No saved suppliers yet.
                    </p>
                `
        );
}

/* =========================================================
   SAVE SUPPLIER
   ========================================================= */

function saveSupplier(s) {

  const key =
    'mc_saved_suppliers';


  const list =
    JSON.parse(
      localStorage.getItem(
        key
      ) || '[]'
    );


  list.unshift({

    ...s,

    savedAt:
      new Date()
        .toISOString(),

    origin:
      ORIGIN.label,

    part:
      $('#part').value
  });


  localStorage.setItem(
    key,
    JSON.stringify(
      list.slice(
        0,
        30
      )
    )
  );


  const msg =
    $('#saveMsg');


  if (msg) {

    msg.textContent =
      'Saved. Find it later under Nearby Suppliers > Saved.';
  }
}


/* =========================================================
   NAV USER
   ========================================================= */

if ($('#user')) {

  $('#user').innerHTML = `

    <span>
      ${esc(
        localStorage.getItem(
          'mc_shop'
        ) || ''
      )}
    </span>

    <a
      href="#"
      class="btn sm alt"
      onclick="
        logout();
        return false;
      "
    >
      Logout
    </a>

  `;
}