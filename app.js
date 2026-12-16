const el = (id) => document.getElementById(id),
  put = (id, h) => (el(id).innerHTML = h),
  v = (id) => el(id).value,
  fmt = (n) => (n == null ? "—" : n.toLocaleString("en-US")),
  usd = (n) => (n == null ? "—" : "$" + fmt(Math.round(n))),
  pct = (n) => n.toFixed(1) + "%",
  sum = (a) => a.reduce((s, n) => s + n, 0),
  mean = (a) => sum(a) / a.length,
  med = (a) => {
    let n = a.length;
    a.sort((a, b) => a - b);
    return n ? (a[Math.floor(n / 2)] + a[Math.floor((n - 1) / 2)]) / 2 : null;
  },
  col = (a, i) => a.map((r) => r[i]),
  price = (a) => med(col(a, 2)),
  avg = (a) => mean(col(a, 2)),
  days = (a) => med(col(a, 6).filter((x) => x != null)),
  unique = (a) => [...new Set(a)].sort(),
  cities = unique(col(sales, 0)),
  unis = Object.keys(centers).sort(),
  years = unique(
    col(sales, 5)
      .filter(Boolean)
      .map((x) => x.slice(0, 4)),
  ),
  beds = unique(col(sales, 3)).sort((a, b) => a - b),
  valid = sales.filter((r) => r[2] >= 10000 && r[2] <= 5000000),
  group = (a, i, k) => a.filter((r) => r[i] === k),
  year = (a, y) => a.filter((r) => r[5].startsWith(y)),
  rows = (a, i, fn) =>
    (i ? unis : cities).map((k) => [k, ...fn(group(a, i, k))]),
  desc = (a, b) => (b[1] ?? -Infinity) - (a[1] ?? -Infinity),
  low = (a, b) => (a[1] ?? Infinity) - (b[1] ?? Infinity),
  tie = (a) =>
    a
      .filter((r) => r[1] === a[0][1])
      .map((r) => r[0])
      .join(" · "),
  lead = (a, f) =>
    a[0][1] == null
      ? "No matching sales. Try broader limits."
      : tie(a) + " — " + f(a[0][1]),
  select = (id, label, options, d) =>
    `<label>${label}<select id="${id}">${options.map((x) => `<option ${x === d ? "selected" : ""}>${x}</option>`).join("")}</select></label>`,
  num = (id, label, d, attr = 'step="any"') =>
    `<label>${label}<input id="${id}" type=number value="${d}" ${attr}></label>`,
  any = ["Any"],
  ui = unis.find((x) => x.includes("Illinois"));
put(
  "status",
  `${fmt(sales.length)} sales across ${cities.length} cities and ${unis.length} university areas. Explore prices, taxes and time to contract.`,
);
put(
  "filters",
  select("campus", "Campus area", any.concat(unis)) +
    select("yr", "Sale year", any.concat(years)) +
    select("bed", "Bedrooms", any.concat(beds)) +
    select("base", "Basement", ["Any", "Yes", "No", "Unknown"]) +
    num("min", "Minimum ($)", 10000) +
    num("max", "Maximum ($)", 5000000) +
    ["near", "far"]
      .map(
        (k, i) =>
          num(
            k,
            i ? "Max miles" : "Min miles",
            i ? 15.1 : 0,
            "min=0 max=15.1 step=0.01",
          ) +
          `<input type=range aria-label="${k} distance" id="${k}Slide" min=0 max=15.1 step=0.01>`,
      )
      .join(""),
);
put(
  "compare",
  ["a", "b"]
    .map(
      (k, i) =>
        `<div>${select(k, "City " + k.toUpperCase(), cities, i ? "Urbana, IL" : "Champaign, IL")}<div id="${k}Stats"></div></div>`,
    )
    .join(""),
);
const titles = [
  "City prices",
  "How far above the median is the mean?",
  "City rankings before and after price limits",
  "Median price growth, 2024–2025",
  "Time to contract",
  "Annual property tax burden",
  "Lowest price by bedroom count",
  "Fastest market in a price range",
  "When do sales close?",
  "How close can you live to campus?",
];
const controls = {
  7: select("rooms", "Exact bedrooms", beds, 3),
  8: num("floor", "Minimum ($)", 200000) + num("cap", "Maximum ($)", 400000),
  9:
    select("city", "City", cities, "Champaign, IL") +
    select("year", "Closing year", years, "2025"),
  10:
    select("area", "Campus area", unis, ui) +
    num("budget", "Budget ($)", 400000) +
    num("minimum", "Minimum bedrooms", 3, "min=0 step=1"),
};
put(
  "report",
  titles
    .map(
      (t, i) =>
        `<section id=q${i + 1}><small>Q${i + 1}</small><h2>${t}</h2><div class=controls>${controls[i + 1] || ""}</div><div aria-live=polite id=r${i + 1}></div></section>`,
    )
    .join(""),
);
const params = new URLSearchParams(location.search),
  inputs = [...document.querySelectorAll("select,input[type=number]")];
for (let e of inputs)
  if (params.has(e.id)) {
    let d = e.value;
    e.value = params.get(e.id);
    if (!e.value) e.value = d;
  }
function chart(
  n,
  answer,
  axis,
  a,
  f,
  extra = () => "",
  hit = (r) => r[1] === a[0][1],
) {
  let max = Math.max(1, ...a.map((r) => Math.abs(r[1])));
  if (n === 9) {
    put(
      "r9",
      `<p class=answer>${answer}</p><h3>${axis}</h3><div class=months>${a.map((r) => `<div class="${hit(r) ? "hit" : ""}">${r[1]}<i style="height:${(160 * r[1]) / max}px"></i>${r[0]}</div>`).join("")}</div>`,
    );
    return;
  }
  let scale = Math.max(
    ...a.flatMap((r) => [r[2], r[3]]).filter(Number.isFinite),
    1,
  );
  function mark(r) {
    if (n === 2)
      return `<div class=pair><i style="width:${(100 * r[2]) / scale}%"></i><i style="width:${(100 * r[3]) / scale}%"></i></div>`;
    if (n === 3)
      return `<svg viewBox="0 0 100 24" preserveAspectRatio="none"><path stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" d="M0 ${12 + r[1] * 5} L100 ${12 - r[1] * 5}"/></svg>`;
    if (n === 4)
      return `<div class=diverge><i style="margin-left:${50 + (Math.min(0, r[1]) * 50) / max}%;width:${(50 * Math.abs(r[1])) / max}%"></i></div>`;
    return `<div class=track><i style="width:${(100 * Math.abs(r[1])) / max}%"></i></div>`;
  }
  put(
    "r" + n,
    `<p class=answer>${answer}</p><h3>${axis}</h3>` +
      a
        .map(
          (r) =>
            `<div class="row ${hit(r) && r[1] != null ? "hit" : ""}"><span>${r[0]}</span>${mark(r)}<b>${f(r[1])}${extra(r)}</b></div>`,
        )
        .join(""),
  );
}
let prices = rows(valid, 0, (a) => [price(a)]).sort(desc);
chart(
  1,
  "Highest median · " + lead(prices, usd),
  "City / median sale price ($)",
  prices,
  usd,
);
let gaps = rows(sales, 0, (a) => [
  ((avg(a) - price(a)) / price(a)) * 100,
  avg(a),
  price(a),
]).sort(desc);
let ath = group(sales, 0, gaps[0][0]),
  top = Math.max(...col(ath, 2));
chart(
  2,
  `${lead(gaps, pct)} above the median. The mean of ${usd(avg(ath))} includes a ${usd(top)} sale that pulls it upward. The median of ${usd(price(ath))} depends only on the middle prices.`,
  "City / gap · mean · median",
  gaps,
  pct,
  (r) => " · " + usd(r[2]) + " · " + usd(r[3]),
);
let ranks = (a) => rows(a, 0, (g) => [avg(g)]).sort(desc),
  after = ranks(valid),
  moves = ranks(sales).map(([k, m], i) => {
    let j = after.findIndex((r) => r[0] === k);
    return [k, i - j, i + 1, j + 1, m, after[j][1]];
  });
chart(
  3,
  moves
    .filter((r) => r[1])
    .map(([k, d]) => k + (d > 0 ? " up " : " down ") + Math.abs(d))
    .join(" · "),
  "City / positions gained · rank before → after",
  moves,
  (d) => (d > 0 ? "+" + d : d),
  (r) => " · " + r[2] + " → " + r[3],
  (r) => r[1],
);
let growth = rows(valid, 1, (a) => {
  let x = price(year(a, "2024")),
    y = price(year(a, "2025"));
  return [((y - x) / x) * 100, x, y];
}).sort(desc);
chart(
  4,
  "Largest rise · " +
    lead(growth, pct) +
    ". Declines · " +
    growth
      .filter((r) => r[1] < 0)
      .map((r) => r[0] + " " + pct(r[1]))
      .join(", "),
  "Campus / change · 2024 and 2025 medians",
  growth,
  pct,
  (r) => " · " + usd(r[2]) + " → " + usd(r[3]),
  (r) => r[1] < 0 || r[1] === growth[0][1],
);
for (let n of [5, 6]) {
  let a = rows(
      n === 5 ? valid : valid.filter((r) => r[7] > 0 && r[7] < r[2] / 10),
      1,
      (g) => [n === 5 ? days(g) : (100 * sum(col(g, 7))) / sum(col(g, 2))],
    ).sort(desc),
    f = n === 5 ? (x) => fmt(x) + " days" : pct;
  chart(
    n,
    (n === 5 ? "Slowest" : "Highest") +
      " · " +
      lead(a, f) +
      ". " +
      (n === 5 ? "Fastest" : "Lowest") +
      " · " +
      lead([...a].reverse(), f),
    "Campus / " + (n === 5 ? "median days" : "tax as % of sale price"),
    a,
    f,
    () => "",
    (r) => [a[0][1], a.at(-1)[1]].includes(r[1]),
  );
}
put(
  "effect",
  "<table><tr><th>Athens, GA</th><th>Mean</th><th>Median</th></tr>" +
    [ath, ath.filter((r) => r[2] !== top), group(valid, 0, gaps[0][0])]
      .map(
        (a, i) =>
          `<tr><td>${["All sales", "Without highest", "Price scope"][i]}</td><td>${usd(avg(a))}</td><td>${usd(price(a))}</td></tr>`,
      )
      .join("") +
    "</table>",
);
function scenarios() {
  for (let n of [7, 8]) {
    let a = rows(
        valid.filter((r) =>
          n === 7
            ? r[3] === +v("rooms")
            : r[2] >= +v("floor") && r[2] <= +v("cap") && r[6] != null,
        ),
        0,
        (g) => [n === 7 ? price(g) : days(g), g.length],
      ).sort(low),
      f = n === 7 ? usd : (x) => fmt(x) + (x == null ? "" : " days");
    chart(
      n,
      (n === 7 ? "Lowest median" : "Shortest median") + " · " + lead(a, f),
      "City / median " + (n === 7 ? "price" : "days") + " · sales used",
      a,
      f,
      (r) => " · " + fmt(r[2]),
    );
  }
  let months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "),
    a = year(group(sales, 0, v("city")), v("year")),
    m = months.map((k, i) => [
      k,
      a.filter((r) => +r[5].slice(5, 7) === i + 1).length,
    ]),
    peak = [...m].sort(desc);
  chart(
    9,
    a.length
      ? "Peak · " + lead(peak, fmt) + " sales"
      : "No recorded sales this year. All months have zero sales.",
    "Closing month / sales at all prices",
    m,
    fmt,
    () => "",
    (r) => r[1] === peak[0][1],
  );
  let d = col(
      group(valid, 1, v("area")).filter(
        (r) => r[2] <= +v("budget") && r[3] >= +v("minimum"),
      ),
      4,
    ),
    mid = med(d);
  chart(
    10,
    d.length
      ? fmt(d.length) + " sales · median distance " + fmt(mid) + " miles"
      : "No matches. Raise the budget or lower the bedroom minimum.",
    "Distance from campus (miles) / sales",
    Array.from({ length: 8 }, (_, i) => [
      2 * i + " to <" + (2 * i + 2),
      d.filter((x) => Math.floor(x / 2) === i).length,
      i,
    ]),
    fmt,
    (r) =>
      mid != null && Math.floor(mid / 2) === r[2]
        ? " · median " + fmt(mid) + " mi"
        : "",
    (r) => mid != null && Math.floor(mid / 2) === r[2],
  );
}
let key = 1,
  dir = -1;
function stats(a) {
  return `<strong>${usd(price(a))}</strong> Median price · ${fmt(a.length)} sales`;
}
function explore() {
  let a = valid.filter(
    (r) =>
      (v("campus") === "Any" || r[1] === v("campus")) &&
      (v("yr") === "Any" || r[5].startsWith(v("yr"))) &&
      (v("bed") === "Any" || r[3] === +v("bed")) &&
      (v("base") === "Any" || r[8] === v("base")) &&
      r[2] >= +v("min") &&
      r[2] <= +v("max") &&
      r[4] >= +v("near") &&
      r[4] <= +v("far"),
  );
  put(
    "kpi",
    a.length
      ? stats(a) + " · " + fmt(days(a)) + " median days"
      : "No sales match. Widen your range or reset the filters.",
  );
  let data = rows(a, 0, (g) => [g.length, price(g)])
    .filter((r) => r[1])
    .sort((a, b) => dir * (key ? a[key] - b[key] : a[0].localeCompare(b[0])));
  put(
    "results",
    "<table><thead><tr>" +
      ["City", "Sales", "Median price"]
        .map(
          (k, i) =>
            `<th aria-sort="${i !== key ? "none" : dir > 0 ? "ascending" : "descending"}"><button onclick="sortBy(${i})">${k}<svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor"><path opacity="${i === key && dir > 0 ? 1 : 0.3}" d="M1 6L6 1L11 6Z"/><path opacity="${i === key && dir < 0 ? 1 : 0.3}" d="M1 8L6 13L11 8Z"/></svg></button></th>`,
        )
        .join("") +
      "</tr></thead><tbody>" +
      data
        .map(
          ([k, n, p]) =>
            `<tr><td>${k}</td><td>${fmt(n)}</td><td>${usd(p)}</td></tr>`,
        )
        .join("") +
      "</tbody></table>",
  );
  let active = v("campus");
  put(
    "map",
    `<h3>Campus map</h3><p>Select a marker or university to filter the city results. Select again to clear.</p><div class=geo>${unis
      .map((k, i) => {
        let [x, y] = centers[k],
          X = ((x + 126) * 1000) / 610,
          Y = ((51 - y) * 1300) / 355;
        return `<button class="pin ${x < -110 ? "west" : ""}" style="--x:${X}%;--y:${Y}%;left:${X}%;top:${Y}%" aria-pressed="${active === k}" aria-label="${k}" title="${k}" onclick="pick('${k}')">${i + 1}</button>`;
      })
      .join(
        "",
      )}</div><div class=legend>${unis.map((k, i) => `<button aria-pressed="${active === k}" onclick="pick('${k}')">${i + 1} · ${k}</button>`).join("")}</div>`,
  );
  let counts = (year) => a.filter((r) => r[5].startsWith(year)).length;
  let dates = years.map((k) => [k, counts(k)]);
  el("map").insertAdjacentHTML(
    "beforeend",
    "<h3>Filtered sales by closing year</h3>" +
      dates
        .map(
          ([k, n]) =>
            `<div class=row><span>${k}</span><div class=track><i style="width:${(100 * n) / Math.max(1, ...col(dates, 1))}%"></i></div><b>${fmt(n)}</b></div>`,
        )
        .join("") +
      "<h3>City results</h3>",
  );
}
function pick(k) {
  el("campus").value = k === v("campus") ? "Any" : k;
  update();
}
function sortBy(i) {
  dir = key === i ? -dir : i ? -1 : 1;
  key = i;
  explore();
}
function update(e) {
  for (let k of ["near", "far"]) {
    if (e?.target.id === k + "Slide") el(k).value = v(k + "Slide");
    if (e?.target.id === k && v(k) !== "")
      el(k).value = Math.min(15.1, Math.max(0, +v(k)));
    el(k + "Slide").value = v(k);
  }
  for (let k of ["a", "b"]) put(k + "Stats", stats(group(valid, 0, v(k))));
  explore();
  scenarios();
  if (location.protocol !== "file:")
    history.replaceState(
      null,
      "",
      "?" +
        new URLSearchParams(inputs.map((e) => [e.id, e.value])) +
        location.hash,
    );
}
document.oninput = (e) => {
  if (e.target.type === "range") {
    clearTimeout(window.sliderTimer);
    window.sliderTimer = setTimeout(() => update(e), 60);
    el(e.target.id.replace("Slide", "")).value = e.target.value;
  } else update(e);
};
el("reset").onclick = () => {
  for (let e of inputs)
    if (e.closest("#filters")) e.value = e.defaultValue ?? "Any";
  update();
};
el("mode").onclick = () =>
  (el("mode").textContent = document.body.classList.toggle("dark")
    ? "Light mode"
    : "Dark mode");
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    el("copy").textContent = "Copied!";
    setTimeout(() => (el("copy").textContent = "Copy link"), 1800);
  } catch {
    prompt("Copy this address", location.href);
  }
};
update();
