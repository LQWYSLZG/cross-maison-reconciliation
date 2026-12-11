// src/ui/monitorPanel.js
// Agent Governance Monitor: a slide-over panel (opened from the header) that
// shows the AI agent's status, a Finance Controls stop/resume kill-switch, and
// the live activity log where every automated action is recorded with its
// evidence. Demonstrates that agent behavior is logged, monitored, and
// stoppable. Pure DOM; reads controller state and calls its governance funcs.

import {
  getState, stopAgent, resumeAgent, isAgentActive, logAgentAction,
} from "./appController.js";

const ACTION_LABELS = {
  AUTO_NORMALIZE: "Auto-normalized",
  ROUTE_TO_REVIEW: "Routed to review",
  BLOCKED: "Blocked (agent stopped)",
  AGENT_STOPPED: "Agent stopped",
  AGENT_RESUMED: "Agent resumed",
};

let overlay = null;

export function openMonitor() {
  if (typeof document === "undefined") return;
  closeMonitor();
  overlay = el("div", { class: "monitor-overlay" });
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeMonitor(); });
  const panel = el("aside", { class: "monitor-panel", role: "dialog", "aria-label": "Agent Governance Monitor" });
  render(panel);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
}

export function closeMonitor() {
  if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
  overlay = null;
}

function rerender() {
  if (!overlay) return;
  const panel = overlay.querySelector(".monitor-panel");
  if (panel) { panel.innerHTML = ""; render(panel); }
}

function render(panel) {
  const state = getState();
  const active = isAgentActive();
  const log = Array.isArray(state.agentLog) ? state.agentLog : [];

  // Header
  const head = el("div", { class: "monitor-head" });
  const title = el("div", {});
  title.appendChild(el("h2", { class: "monitor-title", text: "Agent Governance Monitor" }));
  title.appendChild(el("p", { class: "monitor-sub", text: "Every agent action is logged with its evidence. Finance Controls can stop the agent at any time." }));
  head.appendChild(title);
  const closeBtn = el("button", { type: "button", class: "monitor-close", "aria-label": "Close", text: "\u00d7" });
  closeBtn.addEventListener("click", closeMonitor);
  head.appendChild(closeBtn);
  panel.appendChild(head);

  // Status + kill switch
  const control = el("div", { class: "monitor-control" });
  const status = el("div", { class: active ? "agent-status is-active" : "agent-status is-stopped" });
  status.appendChild(el("span", { class: "agent-status__dot" }));
  status.appendChild(el("span", { class: "agent-status__text", text: active ? "Agent Active" : "Agent Stopped" }));
  control.appendChild(status);
  const toggle = el("button", { type: "button", class: active ? "btn btn--danger btn-agent-toggle" : "btn btn--primary btn-agent-toggle", text: active ? "Stop Agent" : "Resume Agent" });
  toggle.addEventListener("click", () => {
    if (isAgentActive()) stopAgent("Stopped from Monitor by Finance Controls");
    else resumeAgent();
    rerender();
  });
  control.appendChild(toggle);
  panel.appendChild(control);

  // Summary counts
  const counts = log.reduce((m, e) => { m[e.action] = (m[e.action] || 0) + 1; return m; }, {});
  const metrics = el("div", { class: "monitor-metrics" });
  metrics.appendChild(miniMetric(String(log.length), "Actions logged"));
  metrics.appendChild(miniMetric(String(counts.AUTO_NORMALIZE || 0), "Auto-normalized"));
  metrics.appendChild(miniMetric(String(counts.ROUTE_TO_REVIEW || 0), "Routed to review"));
  metrics.appendChild(miniMetric(String(counts.BLOCKED || 0), "Blocked"));
  panel.appendChild(metrics);

  // Activity log (newest first)
  panel.appendChild(el("h3", { class: "monitor-log-title", text: "Activity log" }));
  if (log.length === 0) {
    panel.appendChild(el("p", { class: "empty-state", text: "No agent activity yet. Load a file to see the agent act." }));
    return;
  }
  const list = el("ul", { class: "monitor-log" });
  for (const e of log.slice().reverse()) {
    const li = el("li", { class: "monitor-log__item action-" + String(e.action || "").toLowerCase() });
    const row = el("div", { class: "monitor-log__row" });
    row.appendChild(el("span", { class: "monitor-log__action", text: ACTION_LABELS[e.action] || e.action }));
    row.appendChild(el("span", { class: "monitor-log__time", text: shortTime(e.timestamp) }));
    li.appendChild(row);
    if (e.target) li.appendChild(el("p", { class: "monitor-log__target", text: e.target }));
    if (e.outcome) li.appendChild(el("p", { class: "monitor-log__outcome", text: e.outcome }));
    if (e.evidence) li.appendChild(el("p", { class: "monitor-log__evidence", text: "Evidence: " + e.evidence }));
    list.appendChild(li);
  }
  panel.appendChild(list);
}

function miniMetric(value, label) {
  const m = el("div", { class: "monitor-metric" });
  m.appendChild(el("span", { class: "monitor-metric__value", text: value }));
  m.appendChild(el("span", { class: "monitor-metric__label", text: label }));
  return m;
}

function shortTime(iso) {
  if (!iso) return "";
  try { return new Date(iso).toLocaleTimeString(); } catch (e) { return String(iso); }
}

function el(tag, attrs) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value == null) continue;
    if (key === "text") node.textContent = value;
    else if (key === "class") node.className = value;
    else node.setAttribute(key, value);
  }
  return node;
}
