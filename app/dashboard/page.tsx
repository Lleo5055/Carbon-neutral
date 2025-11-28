// app/dashboard/page.tsx
import React from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabaseClient';
import {
  EF_GRID_ELECTRICITY_KG_PER_KWH,
  EF_GENERIC_ROAD_FUEL_KG_PER_LITRE,
  EF_GENERIC_HFC_REFRIGERANT_KG_PER_KG,
} from '../../lib/emissionFactors';

export const dynamic = 'force-dynamic';

type DashboardMonth = {
  monthLabel: string;
  electricityKwh: number;
  fuelLitres: number;
  refrigerantKg: number;
  totalCo2eKg: number;
};

type DashboardData = {
  months: DashboardMonth[];
  totalCo2eKg: number;
  lastMonth: DashboardMonth | null;
  prevMonth: DashboardMonth | null;
  breakdownBySource: {
    electricitySharePercent: number;
    fuelSharePercent: number;
    refrigerantSharePercent: number;
  };
  hotspot: 'Electricity' | 'Fuel' | 'Refrigerant' | null;
};

function formatKg(v: number) {
  return `${v.toLocaleString()} kg CO₂e`;
}

function formatTonnes(v: number) {
  return `${(v / 1000).toFixed(2)} t CO₂e`;
}

async function getDashboardData(): Promise<DashboardData> {
  const { data, error } = await supabase.from('emissions').select('*');

  if (error || !data) {
    console.error('Error loading emissions for dashboard', error);
    return {
      months: [],
      totalCo2eKg: 0,
      lastMonth: null,
      prevMonth: null,
      breakdownBySource: {
        electricitySharePercent: 0,
        fuelSharePercent: 0,
        refrigerantSharePercent: 0,
      },
      hotspot: null,
    };
  }

  let months: DashboardMonth[] = data.map((row: any) => ({
    monthLabel: row.month ?? 'Unknown month',
    electricityKwh: Number(row.electricity_kw ?? 0),
    fuelLitres: Number(row.fuel_liters ?? 0),
    refrigerantKg: Number(row.refrigerant_kg ?? 0),
    totalCo2eKg: Number(row.total_co2e ?? 0),
  }));

  months = months.sort((a, b) => a.monthLabel.localeCompare(b.monthLabel));

  const totalCo2eKg = months.reduce((sum, m) => sum + m.totalCo2eKg, 0);
  const lastMonth = months.length > 0 ? months[months.length - 1] : null;
  const prevMonth = months.length > 1 ? months[months.length - 2] : null;

  const totalElec = months.reduce(
    (s, m) => s + m.electricityKwh * EF_GRID_ELECTRICITY_KG_PER_KWH,
    0
  );
  const totalFuel = months.reduce(
    (s, m) => s + m.fuelLitres * EF_GENERIC_ROAD_FUEL_KG_PER_LITRE,
    0
  );
  const totalRef = months.reduce(
    (s, m) => s + m.refrigerantKg * EF_GENERIC_HFC_REFRIGERANT_KG_PER_KG,
    0
  );

  const denom = totalElec + totalFuel + totalRef || 1;

  const breakdownBySource = {
    electricitySharePercent: Math.round((totalElec / denom) * 1000) / 10,
    fuelSharePercent: Math.round((totalFuel / denom) * 1000) / 10,
    refrigerantSharePercent: Math.round((totalRef / denom) * 1000) / 10,
  };

  let hotspot: DashboardData['hotspot'] = null;
  const { electricitySharePercent, fuelSharePercent, refrigerantSharePercent } =
    breakdownBySource;

  if (
    refrigerantSharePercent >= fuelSharePercent &&
    refrigerantSharePercent >= electricitySharePercent &&
    (refrigerantSharePercent > 0 ||
      fuelSharePercent > 0 ||
      electricitySharePercent > 0)
  ) {
    hotspot = 'Refrigerant';
  } else if (
    fuelSharePercent >= electricitySharePercent &&
    fuelSharePercent > 0
  ) {
    hotspot = 'Fuel';
  } else if (electricitySharePercent > 0) {
    hotspot = 'Electricity';
  }

  return {
    months: months.slice().reverse(), // latest first for the table
    totalCo2eKg,
    lastMonth,
    prevMonth,
    breakdownBySource,
    hotspot,
  };
}

/** Simple actions panel: Add emission + View emissions. */
function AddEmissionsPanel() {
  const primaryButton =
    'inline-flex items-center justify-center rounded-full border px-4 py-2 text-xs font-medium transition bg-slate-900 text-white border-slate-900 hover:bg-slate-800';
  const secondaryButton =
    'inline-flex items-center justify-center rounded-full border px-4 py-2 text-xs font-medium transition bg-white text-slate-700 border-slate-300 hover:bg-slate-900 hover:text-white';

  return (
    <section className="rounded-xl bg-white border p-6 shadow flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div>
        <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
          Emissions
        </p>
        <h2 className="text-sm font-semibold text-slate-900 mt-1">
          Quick actions
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Add a new emission entry or review your existing records.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/dashboard/emissions" className={primaryButton}>
          + Add emission
        </Link>

        <Link
          href="/dashboard/emissions/view-emissions"
          className={secondaryButton}
        >
          View emissions
        </Link>
      </div>
    </section>
  );
}

export default async function DashboardPage() {
  const {
    months,
    totalCo2eKg,
    lastMonth,
    prevMonth,
    breakdownBySource,
    hotspot,
  } = await getDashboardData();

  const hasData = months.length > 0;

  const lastMonthLabel = lastMonth?.monthLabel ?? '—';
  const lastMonthCo2eKg = lastMonth?.totalCo2eKg ?? 0;
  const prevMonthCo2eKg = prevMonth?.totalCo2eKg ?? 0;

  const monthChangePercent =
    prevMonthCo2eKg > 0
      ? ((lastMonthCo2eKg - prevMonthCo2eKg) / prevMonthCo2eKg) * 100
      : 0;

  const { electricitySharePercent, fuelSharePercent, refrigerantSharePercent } =
    breakdownBySource;

  let focusText = 'Add more data to see clear hotspots.';
  if (hotspot === 'Electricity') {
    focusText =
      'Review AC setpoints, lighting schedules and equipment controls to reduce electricity use.';
  } else if (hotspot === 'Fuel') {
    focusText =
      'Optimise vehicle routes, reduce idling and encourage efficient driving behaviour.';
  } else if (hotspot === 'Refrigerant') {
    focusText =
      'Check for leaks or frequent top-ups on AC / cold-room units and plan a servicing visit.';
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
        {/* HEADER */}
        <section className="rounded-xl bg-white border p-6 shadow">
          <div className="flex justify-between items-start gap-3 flex-wrap">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                Dashboard
              </p>
              <h1 className="text-2xl font-semibold text-slate-900 mt-1">
                Welcome back.
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Overview of your carbon footprint and hotspots for{' '}
                <span className="font-medium">All data</span>.
              </p>
            </div>
          </div>
        </section>

        {/* SIMPLE ACTIONS PANEL */}
        <AddEmissionsPanel />

        {hasData ? (
          <>
            {/* SUMMARY CARDS */}
            <section className="grid md:grid-cols-3 gap-4">
              {/* Total CO2e */}
              <article className="rounded-xl bg-white border p-6 shadow">
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                  Total CO₂e
                </p>
                <p className="text-3xl font-semibold mt-3">
                  {formatTonnes(totalCo2eKg)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {formatKg(totalCo2eKg)} across all reported months.
                </p>
              </article>

              {/* Last reported month */}
              <article className="rounded-xl bg-white border p-6 shadow">
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                  Last reported month
                </p>
                <p className="text-sm font-medium mt-2">{lastMonthLabel}</p>
                <p className="text-xl font-semibold mt-1">
                  {formatTonnes(lastMonthCo2eKg)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  vs previous month:{' '}
                  {prevMonth
                    ? `${
                        monthChangePercent >= 0 ? '+' : ''
                      }${monthChangePercent.toFixed(1)}%`
                    : 'n/a'}
                </p>
              </article>

              {/* Main hotspot */}
              <article className="rounded-xl bg-white border p-6 shadow">
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                  Main hotspot
                </p>
                <p className="text-lg font-medium mt-2">
                  {hotspot ?? 'Not enough data yet'}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Electricity: {electricitySharePercent}% · Fuel:{' '}
                  {fuelSharePercent}% · Refrigerant: {refrigerantSharePercent}%
                </p>
              </article>
            </section>

            {/* WHERE TO FOCUS */}
            <section className="rounded-xl bg-white border p-6 shadow flex flex-col md:flex-row justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                  Where to focus this week
                </p>
                <p className="text-sm mt-2 text-slate-800 max-w-xl">
                  {focusText}
                </p>
              </div>
              <div className="self-start md:self-center">
                <Link
                  href="/dashboard/emissions/view-emissions"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 underline"
                >
                  Open full emissions report →
                </Link>
              </div>
            </section>

            {/* RECENT ACTIVITY TABLE */}
            <section className="rounded-xl bg-white border p-6 shadow">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Recent activity (by month)
                </h2>
                <Link
                  href="/dashboard/emissions/view-emissions"
                  className="text-xs text-indigo-600 hover:text-indigo-700 underline"
                >
                  View full history →
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="p-2 text-left">Month</th>
                      <th className="p-2 text-left">Electricity (kWh)</th>
                      <th className="p-2 text-left">Fuel (litres)</th>
                      <th className="p-2 text-left">Refrigerant (kg)</th>
                      <th className="p-2 text-left">Total CO₂e (kg)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {months.map((m, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="p-2">{m.monthLabel}</td>
                        <td className="p-2">{m.electricityKwh}</td>
                        <td className="p-2">{m.fuelLitres}</td>
                        <td className="p-2">{m.refrigerantKg}</td>
                        <td className="p-2">
                          {m.totalCo2eKg.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* DATA COMPLETENESS */}
            <section className="rounded-xl bg-white border p-6 shadow">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Data completeness
              </h2>
              <p className="text-xs text-slate-500 mb-3">
                Quick check that you&apos;re logging enough data to make this
                report meaningful.
              </p>

              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <div className="flex justify-between border rounded-lg px-3 py-2 bg-slate-50">
                  <span>Electricity data</span>
                  <span className="font-medium text-emerald-700">
                    {months.some((m) => m.electricityKwh > 0)
                      ? 'Present'
                      : 'Missing'}
                  </span>
                </div>
                <div className="flex justify-between border rounded-lg px-3 py-2 bg-slate-50">
                  <span>Fuel data</span>
                  <span className="font-medium text-emerald-700">
                    {months.some((m) => m.fuelLitres > 0)
                      ? 'Present'
                      : 'Missing'}
                  </span>
                </div>
                <div className="flex justify-between border rounded-lg px-3 py-2 bg-slate-50">
                  <span>Refrigerant logs</span>
                  <span className="font-medium text-emerald-700">
                    {months.some((m) => m.refrigerantKg > 0)
                      ? 'Present'
                      : 'Missing'}
                  </span>
                </div>
              </div>
            </section>
          </>
        ) : (
          <section className="rounded-xl bg-white border p-8 text-center shadow">
            <p className="text-sm font-medium text-slate-800">
              No emissions data yet.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Use the &quot;+ Add emission&quot; button above to log your first
              activities.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
