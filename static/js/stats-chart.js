export function renderWeekChart(weeks) {
  const wrap = document.createElement("div");
  wrap.className = "stats-chart";

  const heading = document.createElement("div");
  heading.className = "stats-chart-title";
  heading.textContent = "Chats per week";
  const sub = document.createElement("div");
  sub.className = "stats-chart-sub";
  sub.textContent = "Last 8 weeks";
  wrap.appendChild(heading);
  wrap.appendChild(sub);

  const W = 480;
  const H = 190;
  const L = 34;
  const R = 8;
  const T = 14;
  const B = 26;
  const plotW = W - L - R;
  const plotH = H - T - B;
  const yBase = T + plotH;
  const maxCount = Math.max(...weeks.map((w) => w.count));
  const yMax = Math.max(4, Math.ceil(maxCount / 2) * 2);
  const bandW = plotW / weeks.length;
  const colW = Math.min(24, Math.floor(bandW * 0.6));
  const yFor = (v) => yBase - (v / yMax) * plotH;
  const weekLabel = (start) =>
    new Date(start).toLocaleDateString([], { month: "short", day: "numeric" });
  const ns = (tag) =>
    document.createElementNS("http://www.w3.org/2000/svg", tag);

  const svg = ns("svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("class", "stats-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    "Column chart of chats created per week over the last 8 weeks",
  );

  for (const tick of [0, yMax / 2, yMax]) {
    const y = yFor(tick);
    const line = ns("line");
    line.setAttribute("x1", L);
    line.setAttribute("x2", W - R);
    line.setAttribute("y1", y);
    line.setAttribute("y2", y);
    line.setAttribute("class", "chart-grid");
    svg.appendChild(line);

    const t = ns("text");
    t.setAttribute("x", L - 6);
    t.setAttribute("y", y + 3);
    t.setAttribute("text-anchor", "end");
    t.setAttribute("class", "chart-tick");
    t.textContent = String(tick);
    svg.appendChild(t);
  }

  const tip = document.createElement("div");
  tip.className = "chart-tip";
  tip.hidden = true;
  const tipValue = document.createElement("strong");
  const tipLabel = document.createElement("span");
  tip.appendChild(tipValue);
  tip.appendChild(tipLabel);

  weeks.forEach((w, i) => {
    const bandX = L + i * bandW;
    const x = bandX + (bandW - colW) / 2;
    const yTop = yFor(w.count);

    let col = null;
    if (w.count > 0) {
      const r = Math.min(4, yBase - yTop);
      col = ns("path");
      col.setAttribute(
        "d",
        `M ${x} ${yBase} L ${x} ${yTop + r} Q ${x} ${yTop} ${x + r} ${yTop} ` +
          `L ${x + colW - r} ${yTop} Q ${x + colW} ${yTop} ${x + colW} ${yTop + r} ` +
          `L ${x + colW} ${yBase} Z`,
      );
      col.setAttribute("class", "chart-col");
      svg.appendChild(col);
    }

    if (i === weeks.length - 1 && w.count > 0) {
      const cap = ns("text");
      cap.setAttribute("x", x + colW / 2);
      cap.setAttribute("y", yTop - 5);
      cap.setAttribute("text-anchor", "middle");
      cap.setAttribute("class", "chart-cap");
      cap.textContent = String(w.count);
      svg.appendChild(cap);
    }

    const xl = ns("text");
    xl.setAttribute("x", bandX + bandW / 2);
    xl.setAttribute("y", H - 8);
    xl.setAttribute("text-anchor", "middle");
    xl.setAttribute("class", "chart-tick");
    xl.textContent = weekLabel(w.start);
    svg.appendChild(xl);

    const hit = ns("rect");
    hit.setAttribute("x", bandX);
    hit.setAttribute("y", T);
    hit.setAttribute("width", bandW);
    hit.setAttribute("height", plotH);
    hit.setAttribute("class", "chart-hit");
    hit.setAttribute("tabindex", "0");
    hit.setAttribute(
      "aria-label",
      `Week of ${weekLabel(w.start)}: ${w.count} chat${w.count === 1 ? "" : "s"}`,
    );
    const show = () => {
      tipValue.textContent = `${w.count} chat${w.count === 1 ? "" : "s"}`;
      tipLabel.textContent = `Week of ${weekLabel(w.start)}`;
      tip.hidden = false;
      tip.style.left = `${((bandX + bandW / 2) / W) * 100}%`;
      tip.style.top = `${(yTop / H) * 100}%`;
      if (col) col.classList.add("hover");
    };
    const hide = () => {
      tip.hidden = true;
      if (col) col.classList.remove("hover");
    };
    hit.addEventListener("pointerenter", show);
    hit.addEventListener("pointerleave", hide);
    hit.addEventListener("focus", show);
    hit.addEventListener("blur", hide);
    svg.appendChild(hit);
  });

  const plot = document.createElement("div");
  plot.className = "chart-plot";
  plot.appendChild(svg);
  plot.appendChild(tip);
  wrap.appendChild(plot);

  const details = document.createElement("details");
  details.className = "stats-table";
  const summary = document.createElement("summary");
  summary.textContent = "View as table";
  details.appendChild(summary);
  const table = document.createElement("table");
  const head = document.createElement("tr");
  for (const hText of ["Week of", "Chats"]) {
    const th = document.createElement("th");
    th.textContent = hText;
    head.appendChild(th);
  }
  table.appendChild(head);
  for (const w of weeks) {
    const tr = document.createElement("tr");
    const tdWeek = document.createElement("td");
    tdWeek.textContent = weekLabel(w.start);
    const tdCount = document.createElement("td");
    tdCount.textContent = String(w.count);
    tr.appendChild(tdWeek);
    tr.appendChild(tdCount);
    table.appendChild(tr);
  }
  details.appendChild(table);
  wrap.appendChild(details);

  return wrap;
}
