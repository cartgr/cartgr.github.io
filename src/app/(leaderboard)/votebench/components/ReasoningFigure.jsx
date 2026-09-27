'use client';

import { useState } from 'react';
import { TASKS, referenceRow, value, fmt3, fmtPct } from '../lib/data';

const METRICS = [
  { key: 'log_loss', label: 'Log loss', direction: '↓', format: fmt3 },
  { key: 'accuracy', label: 'Accuracy', direction: '↑', format: (v) => `${fmtPct(v)}%` },
];
const label = (effort) => effort[0].toUpperCase() + effort.slice(1);
const number = (v) => Math.round(v).toLocaleString('en-US');

export default function ReasoningFigure({ reasoning, rows, data }) {
  const [active, setActive] = useState('log_loss');
  const arms = reasoning.arms.filter((a) => a.status === 'complete'
    && TASKS.every((t) => a.results[t.id]?.studies === data.benchmark.studies));
  if (!arms.length) return null;
  const W = 360, H = 248;
  const m = { l: 48, r: 26, t: 28, b: 52 };
  // Log-scale token axis: reasoning effort grows roughly multiplicatively, so equal ratios get equal distance.
  const tokens = arms.flatMap((a) => TASKS.map((t) => a.results[t.id].reasoning_tokens_per_request));
  const NICE = [50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000];
  const xMin = [...NICE].reverse().find((t) => t <= Math.min(...tokens) / 1.2) ?? NICE[0];
  const xMax = NICE.find((t) => t >= Math.max(...tokens) * 1.2) ?? NICE[NICE.length - 1];
  const x = (v) => m.l + (Math.log(v / xMin) / Math.log(xMax / xMin)) * (W - m.l - m.r);
  const xTicks = NICE.filter((t) => t >= xMin && t <= xMax);

  return (
    <div data-reasoning-figure>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Reasoning curve metric" className="inline-flex gap-1 rounded border border-rule p-1">
          {METRICS.map((metric) => (
            <button key={metric.key} type="button" data-reasoning-metric={metric.key}
              aria-pressed={active === metric.key} aria-controls={`reasoning-panel-${metric.key}`}
              onClick={() => setActive(metric.key)}
              className="focus-ring rounded-sm px-3 py-1.5 text-[13px] text-ink2 aria-pressed:bg-tint aria-pressed:font-semibold aria-pressed:text-ink">
              {metric.label} {metric.direction}
            </button>
          ))}
        </div>
        {reasoning.pending.length > 0 && <p className="text-[13px] text-ink3">{reasoning.pending.map((p) => label(p.effort)).join(', ')}: awaiting a complete score</p>}
      </div>
      {METRICS.map((metric) => {
        const panels = TASKS.map((task) => {
          const ref = referenceRow(rows, data, task.id);
          return { task, ref, refValue: ref ? value(ref, task.id, metric.key) : null };
        });
        const values = [...arms.flatMap((a) => TASKS.map((t) => a.results[t.id][metric.key])), ...panels.map((p) => p.refValue)].filter((v) => v !== null);
        const step = metric.key === 'accuracy' ? 0.05 : 0.1;
        const lo = Math.max(0, Math.floor((Math.min(...values) - step * 0.4) / step) * step);
        const hi = Math.min(metric.key === 'accuracy' ? 1 : Infinity, Math.ceil((Math.max(...values) + step * 0.4) / step) * step);
        const y = (v) => H - m.b - ((v - lo) / (hi - lo)) * (H - m.t - m.b);
        const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
        return (
          <div key={metric.key} id={`reasoning-panel-${metric.key}`} data-reasoning-panel={metric.key} hidden={active !== metric.key}>
            <div className="grid gap-8 sm:grid-cols-2">
              {panels.map(({ task, ref, refValue }) => {
                const points = arms.map((a) => ({ effort: a.effort, ...a.results[task.id] }));
                const summary = points.map((p) => `${label(p.effort)}: ${metric.format(p[metric.key])}, ${number(p.reasoning_tokens_per_request)} reasoning tokens`).join('; ');
                return (
                  <figure key={task.id} className="m-0">
                    <figcaption className="mb-2 text-[13px] text-ink"><span className="font-semibold">{task.label}</span><span className="text-ink3"> · {metric.label.toLowerCase()} {metric.direction}</span></figcaption>
                    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${task.label}. ${summary}.`}>
                      {ticks.map((t, i) => <g key={i}>
                        <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} className="stroke-rule" />
                        <text x={m.l - 9} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" className="fill-ink3 num">{metric.key === 'accuracy' ? `${Math.round(t * 100)}%` : t.toFixed(1)}</text>
                      </g>)}
                      {xTicks.map((t) => <g key={t}>
                        <line x1={x(t)} x2={x(t)} y1={H - m.b} y2={H - m.b + 4} className="stroke-rule" />
                        <text x={x(t)} y={H - m.b + 18} textAnchor="middle" fontSize="11" className="fill-ink3 num">{number(t)}</text>
                      </g>)}
                      {refValue !== null && <line x1={m.l} x2={W - m.r} y1={y(refValue)} y2={y(refValue)} className="stroke-ink2" strokeDasharray="4 3" />}
                      <polyline points={points.map((p) => `${x(p.reasoning_tokens_per_request)},${y(p[metric.key])}`).join(' ')} fill="none" className="stroke-api" strokeWidth="1.7" />
                      {points.map((p) => <g key={p.effort} data-reasoning-point={p.effort}>
                        <circle cx={x(p.reasoning_tokens_per_request)} cy={y(p[metric.key])} r="4" className="fill-api"><title>{label(p.effort)}: {metric.format(p[metric.key])}; {number(p.reasoning_tokens_per_request)} reasoning tokens per accepted request</title></circle>
                        <text x={x(p.reasoning_tokens_per_request)} y={y(p[metric.key]) - 13} textAnchor="middle" fontSize="11" className="halo fill-ink num">{label(p.effort)} · {metric.format(p[metric.key])}</text>
                      </g>)}
                      <text x={(m.l + W - m.r) / 2} y={H - 7} textAnchor="middle" fontSize="11" className="fill-ink3">Mean reasoning tokens per request (log scale) →</text>
                    </svg>
                    {ref && refValue !== null && <p className="mt-1 flex items-center gap-2 text-[12px] text-ink2"><svg width="22" height="6" aria-hidden="true"><line x1="0" x2="22" y1="3" y2="3" className="stroke-ink2" strokeDasharray="4 3" /></svg><span>Reference: {ref.name.toLowerCase()}, <span className="num">{metric.format(refValue)}</span></span></p>}
                  </figure>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className="mt-5 max-w-prose space-y-2 text-[13px] leading-[21px] text-ink2">
        <p>Each point covers all 32 studies for its task. Tokens are averaged over accepted requests, excluding retries;
          lines connect the observed settings. Raw log loss is primary.</p>
        <p>Low was collected earlier with a 4,096-token reasoning allowance; medium and high use 24,576.
          Effort, token allowance and run date vary in this comparison.</p>
      </div>
      <details className="mt-4 text-[13px] text-ink2">
        <summary className="focus-ring w-fit cursor-pointer text-ink">Values and compute</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[550px] border-collapse border-y border-ink text-[13px]">
            <caption className="sr-only">Luna reasoning effort, measured tokens and scores</caption>
            <thead><tr className="border-b border-rule">{['Effort', 'Task', 'Reasoning tokens / request', 'Log loss ↓', 'Accuracy ↑'].map((h, i) => <th key={h} scope="col" className={`px-2 py-2 font-semibold ${i < 2 ? 'text-left' : 'text-right'}`}>{h}</th>)}</tr></thead>
            <tbody>{arms.flatMap((a) => TASKS.map((t) => <tr key={`${a.effort}-${t.id}`} className="border-b border-rule">
              <th scope="row" className="px-2 py-2 text-left font-normal">{label(a.effort)}</th><td className="px-2 py-2">{t.short}</td>
              <td className="num px-2 py-2 text-right">{number(a.results[t.id].reasoning_tokens_per_request)}</td>
              <td className="num px-2 py-2 text-right">{fmt3(a.results[t.id].log_loss)}</td><td className="num px-2 py-2 text-right">{fmtPct(a.results[t.id].accuracy)}%</td>
            </tr>))}</tbody>
          </table>
        </div>
        <a className="mt-3 inline-block underline underline-offset-2" href="/data/votebench-reasoning.json" download>Download reasoning data (JSON)</a>
      </details>
    </div>
  );
}
