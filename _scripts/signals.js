/*
  Data page (data/index.md): recovery example and code tabs.
  Does nothing on pages without these components. Styles in _styles/signals.scss.
*/

{
  const SVG = "http://www.w3.org/2000/svg";
  let chartCount = 0;

  // ---------- helpers ----------

  const html = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const svg = (tag, attributes = {}) => {
    const node = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(attributes))
      node.setAttribute(key, value);
    return node;
  };

  const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

  // ---------- data ----------

  const requests = new Map();

  // record CSV with the columns time_s, input_V, output_V
  const loadRecord = (url) => {
    if (!requests.has(url))
      requests.set(
        url,
        fetch(url)
          .then((response) => {
            if (!response.ok) throw new Error(response.statusText);
            return response.text();
          })
          .then((text) => {
            const rows = text.trim().split(/\r?\n/).slice(1);
            const t = new Float64Array(rows.length);
            const x = new Float64Array(rows.length);
            const y = new Float64Array(rows.length);
            rows.forEach((row, index) => {
              const cells = row.split(",");
              t[index] = +cells[0];
              x[index] = +cells[1];
              y[index] = +cells[2];
            });
            return { t, x, y };
          })
      );
    return requests.get(url);
  };

  // ---------- recovery, the same steps as the code on the page ----------

  const median = (values) => {
    const sorted = Float64Array.from(values).sort();
    const half = sorted.length >> 1;
    return sorted.length % 2
      ? sorted[half]
      : (sorted[half - 1] + sorted[half]) / 2;
  };

  // round half to even, as numpy does
  const roundEven = (value) =>
    Math.abs(value % 1) === 0.5 ? 2 * Math.round(value / 2) : Math.round(value);

  // median filter whose window is padded with the edge values
  const medianFilter = (values, size) => {
    const half = size >> 1;
    const last = values.length - 1;
    const window = new Float64Array(size);
    return values.map((_, index) => {
      for (let offset = -half; offset <= half; offset++)
        window[offset + half] = values[clamp(index + offset, 0, last)];
      return median(window);
    });
  };

  const unfold = ({ x, y }, lambda) => {
    const k = new Float64Array(y.length);
    const unfolded = Float64Array.from(y);
    for (let n = 1; n < y.length; n++) {
      const reference = median(unfolded.subarray(Math.max(n - 7, 0), n));
      k[n] = roundEven((reference - y[n]) / (2 * lambda));
      unfolded[n] = y[n] + 2 * lambda * k[n];
    }
    const recovered = medianFilter(unfolded, 5);
    // recovery is unique up to a constant, so align the mean with the input
    let shift = 0;
    for (let n = 0; n < y.length; n++) shift += x[n] - recovered[n];
    shift /= y.length;
    return { recovered: recovered.map((value) => value + shift), k };
  };

  // ---------- axes ----------

  const niceTicks = (low, high, count) => {
    const raw = (high - low || 1) / count;
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    const fraction = raw / magnitude;
    const step =
      (fraction < 1.5 ? 1 : fraction < 3 ? 2 : fraction < 7 ? 5 : 10) *
      magnitude;
    const ticks = [];
    for (
      let value = Math.ceil(low / step - 1e-9) * step;
      value <= high + step * 1e-9;
      value += step
    )
      ticks.push(Math.abs(value) < step * 1e-9 ? 0 : value);
    const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    return { ticks, digits };
  };

  const formatNumber = (value, digits) =>
    value.toFixed(digits).replace("-", "−");

  // ---------- chart ----------

  /*
    panels: [{ height, label, integer, series: [{ key, name, kind, className,
    legend }] }], kind is "line", "band" or "step". Panels share the time axis.
  */
  class Chart {
    constructor(root, panels) {
      this.root = root;
      this.panels = panels;
      this.id = ++chartCount;
      this.hidden = new Set();
      this.margin = { left: 52, right: 14, top: 22, bottom: 40, gap: 26 };

      root.classList.add("wave");
      this.toolbar = html("div", "wave-toolbar");
      this.legend = html("div", "wave-legend");
      this.reset = html("button", "wave-reset", "Reset zoom");
      this.reset.type = "button";
      this.reset.hidden = true;
      this.reset.addEventListener("click", () => this.zoom(null));
      this.hint = html("span", "wave-hint", "Drag to zoom");
      const tools = html("div", "wave-tools");
      tools.append(this.hint, this.reset);
      this.toolbar.append(this.legend, tools);

      this.frame = html("div", "wave-frame");
      this.svg = svg("svg", { class: "wave-svg", tabindex: "0", role: "img" });
      this.tip = html("div", "wave-tip");
      this.tip.hidden = true;
      this.status = html("p", "wave-status");
      this.frame.append(this.svg, this.tip, this.status);
      root.append(this.toolbar, this.frame);

      for (const panel of panels)
        for (const series of panel.series) {
          if (series.legend === false) continue;
          const item = html("button", "wave-key");
          item.type = "button";
          item.setAttribute("aria-pressed", "true");
          item.dataset.kind = series.kind;
          const swatch = html("span", "wave-swatch " + series.className);
          item.append(swatch, document.createTextNode(series.name));
          item.addEventListener("click", () => {
            const visible = this.hidden.has(series.key);
            if (visible) this.hidden.delete(series.key);
            else this.hidden.add(series.key);
            item.setAttribute("aria-pressed", String(visible));
            this.render();
          });
          this.legend.append(item);
        }

      this.bindPointer();
      this.bindKeys();
      new ResizeObserver(() => this.data && this.render()).observe(this.frame);
    }

    setLoading(loading) {
      this.frame.toggleAttribute("data-loading", loading);
    }

    setError(message) {
      this.status.textContent = message;
      this.setLoading(false);
    }

    setData(data, label) {
      this.data = data;
      this.svg.setAttribute("aria-label", label);
      const { t } = data;
      const span = t[t.length - 1] - t[0];
      this.unit = span >= 1e-3 ? { scale: 1e3, name: "ms" } : { scale: 1e6, name: "µs" };
      this.full = [0, t.length - 1];
      this.view = this.full.slice();
      this.reset.hidden = true;
      this.hint.hidden = false;
      this.hideCursor();
      this.status.textContent = "";
      this.setLoading(false);
      this.render();
    }

    // index range shown, null resets
    zoom(range) {
      if (!this.data) return;
      if (!range) this.view = this.full.slice();
      else {
        let [start, end] = range.map((value) => clamp(Math.round(value), ...this.full));
        if (start > end) [start, end] = [end, start];
        if (end - start < 8) {
          const middle = (start + end) / 2;
          start = clamp(Math.round(middle - 4), ...this.full);
          end = clamp(start + 8, ...this.full);
        }
        this.view = [start, end];
      }
      const zoomed = this.view[0] !== this.full[0] || this.view[1] !== this.full[1];
      this.reset.hidden = !zoomed;
      this.hint.hidden = zoomed;
      this.render();
    }

    // ----- layout -----

    layout() {
      const { left, right, top, bottom, gap } = this.margin;
      const width = Math.max(this.frame.clientWidth, 280);
      let y = top;
      const panels = this.panels.map((panel) => {
        const box = { ...panel, top: y, bottom: y + panel.height };
        y += panel.height + gap;
        return box;
      });
      const height = panels[panels.length - 1].bottom + bottom;
      return { width, height, left, right: width - right, panels };
    }

    xOf(index) {
      const { t } = this.data;
      const [start, end] = this.view;
      return (
        this.box.left +
        ((t[index] - t[start]) / (t[end] - t[start])) * (this.box.right - this.box.left)
      );
    }

    indexAt(px) {
      const [start, end] = this.view;
      const fraction = (px - this.box.left) / (this.box.right - this.box.left);
      return clamp(Math.round(start + fraction * (end - start)), start, end);
    }

    range(panel) {
      const [start, end] = this.view;
      let low = Infinity;
      let high = -Infinity;
      for (const series of panel.series) {
        if (this.hidden.has(series.key)) continue;
        const values = this.data[series.key];
        for (let i = start; i <= end; i++) {
          if (values[i] < low) low = values[i];
          if (values[i] > high) high = values[i];
        }
      }
      if (!isFinite(low)) [low, high] = [-1, 1];
      if (panel.integer) return [low - 0.5, high + 0.5];
      const pad = Math.max((high - low) * 0.08, 0.02);
      return [low - pad, high + pad];
    }

    // ----- drawing -----

    render() {
      if (!this.data) return;
      const box = (this.box = this.layout());
      const { width, height, left, right } = box;
      const [start, end] = this.view;
      const { t } = this.data;
      const node = this.svg;
      node.replaceChildren();
      node.setAttribute("viewBox", `0 0 ${width} ${height}`);
      node.setAttribute("width", width);
      node.setAttribute("height", height);

      // time axis ticks
      const t0 = t[start] * this.unit.scale;
      const t1 = t[end] * this.unit.scale;
      const time = niceTicks(t0, t1, Math.max(3, Math.floor((right - left) / 90)));
      const xTime = (value) => left + ((value - t0) / (t1 - t0)) * (right - left);

      for (const panel of box.panels) {
        const [low, high] = (panel.yRange = this.range(panel));
        panel.yOf = (value) =>
          panel.bottom - ((value - low) / (high - low)) * (panel.bottom - panel.top);
        const grid = svg("g", { class: "wave-grid" });
        const labels = svg("g", { class: "wave-label" });

        // horizontal grid and value ticks
        const values = panel.integer
          ? { ticks: [], digits: 0 }
          : niceTicks(low, high, Math.max(2, Math.round(panel.height / 55)));
        if (panel.integer)
          for (let v = Math.ceil(low); v <= high; v++) values.ticks.push(v);
        for (const value of values.ticks) {
          const y = Math.round(panel.yOf(value)) + 0.5;
          grid.append(svg("line", { x1: left, x2: right, y1: y, y2: y }));
          const label = svg("text", { x: left - 8, y, "text-anchor": "end", dy: "0.32em" });
          label.textContent = formatNumber(value, values.digits);
          labels.append(label);
        }

        // vertical grid
        for (const value of time.ticks) {
          const x = Math.round(xTime(value)) + 0.5;
          grid.append(svg("line", { x1: x, x2: x, y1: panel.top, y2: panel.bottom }));
        }

        // panel title above its plot
        const title = svg("text", { x: left, y: panel.top - 8, class: "wave-axis-title" });
        title.textContent = panel.label;
        labels.append(title);

        // baseline
        const axisY = Math.round(panel.bottom) + 0.5;
        grid.append(svg("line", { x1: left, x2: right, y1: axisY, y2: axisY, class: "wave-axis" }));

        // series, clipped to the plot
        const clipId = `wave-clip-${this.id}-${box.panels.indexOf(panel)}`;
        const clip = svg("clipPath", { id: clipId });
        clip.append(
          svg("rect", { x: left, y: panel.top - 4, width: right - left, height: panel.bottom - panel.top + 8 })
        );
        const marks = svg("g", { "clip-path": `url(#${clipId})` });
        for (const series of panel.series) {
          if (this.hidden.has(series.key)) continue;
          marks.append(
            svg("path", {
              d: this.path(series, panel, start, end),
              class: `wave-${series.kind} ${series.className}`,
            })
          );
        }
        node.append(clip, grid, marks, labels);
      }

      // time labels below the last panel
      const lastPanel = box.panels[box.panels.length - 1];
      const timeLabels = svg("g", { class: "wave-label" });
      for (const value of time.ticks) {
        const label = svg("text", {
          x: xTime(value),
          y: lastPanel.bottom + 18,
          "text-anchor": "middle",
        });
        label.textContent = formatNumber(value, time.digits);
        timeLabels.append(label);
      }
      const timeTitle = svg("text", {
        x: right,
        y: lastPanel.bottom + 36,
        "text-anchor": "end",
        class: "wave-axis-title",
      });
      timeTitle.textContent = `Time (${this.unit.name})`;
      timeLabels.append(timeTitle);
      node.append(timeLabels);

      // hover layer
      this.overlay = svg("g", { class: "wave-overlay" });
      this.brush = svg("rect", { class: "wave-brush", y: box.panels[0].top, height: lastPanel.bottom - box.panels[0].top, width: 0 });
      this.brush.style.display = "none";
      this.crosshair = svg("g", { class: "wave-crosshair" });
      this.crosshair.style.display = "none";
      this.hit = svg("rect", {
        class: "wave-hit",
        x: left,
        y: box.panels[0].top,
        width: right - left,
        height: lastPanel.bottom - box.panels[0].top,
      });
      this.overlay.append(this.brush, this.crosshair, this.hit);
      node.append(this.overlay);
      this.bindHit();
      if (this.cursor !== null) this.showCursor(this.cursor);
    }

    // path with at most about four points per pixel column
    path(series, panel, start, end) {
      const values = this.data[series.key];
      const columns = this.box.right - this.box.left;
      const step = Math.max(1, Math.floor((end - start + 1) / (columns * 2)));
      const from = Math.max(start - 1, 0);
      const to = Math.min(end + 1, values.length - 1);
      let d = "";
      let previous = null;
      const point = (index) => {
        const x = this.xOf(index).toFixed(1);
        const y = panel.yOf(values[index]).toFixed(1);
        if (series.kind === "step" && previous !== null)
          d += `H${x}V${y}`;
        else d += `${previous === null ? "M" : "L"}${x},${y}`;
        previous = index;
      };
      if (step === 1) for (let i = from; i <= to; i++) point(i);
      else
        for (let i = from; i <= to; i += step) {
          let low = i;
          let high = i;
          for (let j = i; j < Math.min(i + step, to + 1); j++) {
            if (values[j] < values[low]) low = j;
            if (values[j] > values[high]) high = j;
          }
          for (const index of low < high ? [low, high] : [high, low]) point(index);
        }
      return d;
    }

    // ----- interaction -----

    showCursor(index, pointerY = null) {
      const box = this.box;
      this.cursor = index;
      const x = this.xOf(index);
      const group = this.crosshair;
      group.replaceChildren();
      group.style.display = "";
      const top = box.panels[0].top;
      const bottom = box.panels[box.panels.length - 1].bottom;
      group.append(svg("line", { x1: x, x2: x, y1: top, y2: bottom }));

      const rows = [];
      for (const panel of box.panels)
        for (const series of panel.series) {
          if (this.hidden.has(series.key)) continue;
          const value = this.data[series.key][index];
          if (series.kind !== "step")
            group.append(
              svg("circle", { cx: x, cy: panel.yOf(value), r: 4, class: `wave-dot ${series.className}` })
            );
          rows.push({ series, value, integer: panel.integer });
        }

      // tooltip, values first
      const tip = this.tip;
      tip.replaceChildren();
      const time = this.data.t[index] * this.unit.scale;
      const span = (this.data.t[this.view[1]] - this.data.t[this.view[0]]) * this.unit.scale;
      tip.append(
        html("div", "wave-tip-time", `t = ${formatNumber(time, Math.max(0, 3 - Math.floor(Math.log10(span))))} ${this.unit.name}`)
      );
      for (const { series, value, integer } of rows) {
        const row = html("div", "wave-tip-row");
        row.append(
          html("span", "wave-swatch " + series.className),
          html("strong", "", integer ? formatNumber(value, 0) : `${formatNumber(value, 3)} V`),
          html("span", "wave-tip-name", series.name)
        );
        row.querySelector(".wave-swatch").dataset.kind = series.kind;
        tip.append(row);
      }
      tip.hidden = false;
      const frameWidth = this.frame.clientWidth;
      const tipWidth = tip.offsetWidth;
      const tipHeight = tip.offsetHeight;
      const left = x + 14 + tipWidth > frameWidth ? x - 14 - tipWidth : x + 14;

      // below the pointer (above it near the bottom), so that moving the
      // pointer up or down moves the tooltip off the data without changing t
      let tipTop = top;
      if (pointerY !== null) {
        tipTop = pointerY + 16;
        if (tipTop + tipHeight > bottom) tipTop = pointerY - 16 - tipHeight;
        tipTop = clamp(tipTop, top, Math.max(top, bottom - tipHeight));
      }
      tip.style.left = `${Math.max(left, 0)}px`;
      tip.style.top = `${tipTop}px`;
    }

    hideCursor() {
      this.cursor = null;
      if (this.crosshair) this.crosshair.style.display = "none";
      this.tip.hidden = true;
    }

    pointerX(event) {
      const rect = this.svg.getBoundingClientRect();
      return ((event.clientX - rect.left) / rect.width) * this.box.width;
    }

    pointerY(event) {
      const rect = this.svg.getBoundingClientRect();
      return ((event.clientY - rect.top) / rect.height) * this.box.height;
    }

    bindPointer() {
      this.drag = null;
    }

    // the hit rectangle is redrawn with the chart, so its listeners are too
    bindHit() {
      const hit = this.hit;
      hit.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        this.drag = { start: this.pointerX(event), id: event.pointerId };
        hit.setPointerCapture(event.pointerId);
      });
      hit.addEventListener("pointermove", (event) => {
        const px = clamp(this.pointerX(event), this.box.left, this.box.right);
        if (this.drag) {
          const from = Math.min(this.drag.start, px);
          const width = Math.abs(px - this.drag.start);
          this.brush.style.display = width > 3 ? "" : "none";
          this.brush.setAttribute("x", from);
          this.brush.setAttribute("width", width);
        }
        this.showCursor(this.indexAt(px), this.pointerY(event));
      });
      const finish = (event) => {
        if (!this.drag) return;
        const px = clamp(this.pointerX(event), this.box.left, this.box.right);
        const start = this.drag.start;
        this.drag = null;
        this.brush.style.display = "none";
        if (Math.abs(px - start) > 6) this.zoom([this.indexAt(start), this.indexAt(px)]);
      };
      hit.addEventListener("pointerup", finish);
      hit.addEventListener("pointercancel", () => {
        this.drag = null;
        this.brush.style.display = "none";
      });
      hit.addEventListener("pointerleave", () => {
        if (!this.drag) this.hideCursor();
      });
      hit.addEventListener("dblclick", () => this.zoom(null));
    }

    bindKeys() {
      this.svg.addEventListener("focus", () => {
        if (this.data && this.cursor === null)
          this.showCursor(Math.round((this.view[0] + this.view[1]) / 2));
      });
      this.svg.addEventListener("blur", () => this.hideCursor());
      this.svg.addEventListener("keydown", (event) => {
        if (!this.data) return;
        const [start, end] = this.view;
        const span = end - start;
        const cursor = this.cursor ?? Math.round((start + end) / 2);
        const move = (index) => {
          event.preventDefault();
          this.showCursor(clamp(index, start, end));
        };
        if (event.key === "ArrowRight") move(cursor + Math.max(1, Math.round(span / (event.shiftKey ? 10 : 100))));
        else if (event.key === "ArrowLeft") move(cursor - Math.max(1, Math.round(span / (event.shiftKey ? 10 : 100))));
        else if (event.key === "Home") move(start);
        else if (event.key === "End") move(end);
        else if (event.key === "+" || event.key === "=") {
          event.preventDefault();
          this.zoom([cursor - span / 4, cursor + span / 4]);
        } else if (event.key === "-") {
          event.preventDefault();
          this.zoom([cursor - span, cursor + span]);
        } else if (event.key === "Escape") this.zoom(null);
      });
    }
  }

  // ---------- components ----------

  const voltagePanel = (series) => ({ height: 300, label: "Voltage (V)", series });

  const initDemo = (root) => {
    const chart = new Chart(root, [
      voltagePanel([
        { key: "x", name: "Input (reference)", kind: "band", className: "wave-input" },
        { key: "y", name: "Folded output", kind: "line", className: "wave-output" },
        { key: "recovered", name: "Recovered", kind: "line", className: "wave-recovered" },
      ]),
      {
        height: 84,
        label: "Folding integer k[n]",
        integer: true,
        series: [{ key: "k", name: "k[n]", kind: "step", className: "wave-ink", legend: false }],
      },
    ]);
    chart.setLoading(true);
    loadRecord(root.dataset.csv)
      .then((data) => {
        const { recovered, k } = unfold(data, +root.dataset.lambda);
        chart.setData(
          { ...data, recovered, k },
          `Record ${root.dataset.record}, input, folded output, recovered signal and folding integer`
        );
      })
      .catch(() => chart.setError("The record could not be loaded."));
  };

  // turn consecutive code blocks into tabs, labeled by language
  const initCodeTabs = (root) => {
    const blocks = [...root.querySelectorAll(":scope > div.highlighter-rouge")];
    const bar = html("div", "code-tab-bar");
    bar.setAttribute("role", "tablist");
    const copy = html("button", "code-copy", "Copy");
    copy.type = "button";
    const buttons = blocks.map((block, index) => {
      const language = [...block.classList]
        .find((name) => name.startsWith("language-"))
        ?.replace("language-", "");
      const button = html("button", "code-tab", { python: "Python", matlab: "MATLAB" }[language] || language);
      button.type = "button";
      button.setAttribute("role", "tab");
      button.addEventListener("click", () => {
        blocks.forEach((other, j) => (other.hidden = j !== index));
        buttons.forEach((other, j) => other.setAttribute("aria-selected", String(j === index)));
      });
      return button;
    });
    copy.addEventListener("click", () => {
      const block = blocks.find((block) => !block.hidden);
      navigator.clipboard?.writeText(block.querySelector("code").textContent).then(() => {
        copy.textContent = "Copied";
        setTimeout(() => (copy.textContent = "Copy"), 1500);
      });
    });
    bar.append(...buttons, copy);
    root.prepend(bar);
    buttons[0].click();
  };

  window.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".unfold-demo").forEach(initDemo);
    document.querySelectorAll(".code-tabs").forEach(initCodeTabs);
  });
}
