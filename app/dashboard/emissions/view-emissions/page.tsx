// app/dashboard/emissions/view-emissions/page.tsx
import React from 'react';
import Link from 'next/link';
import { supabase } from '../../../../lib/supabaseClient';
import {
  EF_GRID_ELECTRICITY_KG_PER_KWH,
  EF_GENERIC_ROAD_FUEL_KG_PER_LITRE,
  EF_GENERIC_HFC_REFRIGERANT_KG_PER_KG,
} from '../../../../lib/emissionFactors';
import DownloadReportButton, {
  ReportMonth as ReportMonthForButton,
} from './DownloadReportButton';

export const dynamic = 'force-dynamic';

type ReportMonth = ReportMonthForButton;

type PeriodKey = '1m' | '3m' | '6m' | '12m' | 'all' | 'custom';

type EmissionsReport = {
  periodLabel: string;
  months: ReportMonth[];
  breakdownBySource: {
    electricitySharePercent: number;
    fuelSharePercent: number;
    refrigerantSharePercent: number;
  };
  suggestions: string[];
  availableMonths: string[];
};

function formatKg(v: number) {
  return `${v.toLocaleString()} kg`;
}

function formatTonnes(v: number) {
  return `${(v / 1000).toFixed(2)} t CO₂e`;
}

function labelForPeriod(
  period: PeriodKey,
  customStart?: string | null,
  customEnd?: string | null
): string {
  if (period === 'custom' && customStart && customEnd) {
    return `${customStart} – ${customEnd}`;
  }
  switch (period) {
    case '1m':
      return 'Last 1 month';
    case '3m':
      return 'Last 3 months';
    case '6m':
      return 'Last 6 months';
    case '12m':
      return 'Last 12 months';
    case 'all':
    default:
      return 'All data';
  }
}

function applyFixedPeriod(
  allMonths: ReportMonth[],
  period: PeriodKey
): ReportMonth[] {
  if (period === 'all' || period === 'custom') return allMonths;

  const countMap: Record<PeriodKey, number> = {
    all: allMonths.length,
    custom: allMonths.length,
    '1m': 1,
    '3m': 3,
    '6m': 6,
    '12m': 12,
  };

  const n = countMap[period] ?? allMonths.length;
  return allMonths.slice(-n);
}

function applyCustomRange(
  allMonths: ReportMonth[],
  customStart?: string | null,
  customEnd?: string | null
): ReportMonth[] {
  if (!customStart || !customEnd) return allMonths;

  const labels = allMonths.map((m) => m.monthLabel);
  const startIdx = labels.indexOf(customStart);
  const endIdx = labels.indexOf(customEnd);

  if (startIdx === -1 || endIdx === -1 || startIdx > endIdx) {
    return allMonths;
  }

  return allMonths.slice(startIdx, endIdx + 1);
}

async function getEmissionsReport(
  period: PeriodKey,
  customStart?: string | null,
  customEnd?: string | null
): Promise<EmissionsReport> {
  const { data, error } = await supabase
    .from('emissions')
    .select('*')
    .order('month', { ascending: true });

  if (error || !data) {
    console.error('Error loading emissions', error);
    return {
      periodLabel: labelForPeriod(period, customStart, customEnd),
      months: [],
      breakdownBySource: {
        electricitySharePercent: 0,
        fuelSharePercent: 0,
        refrigerantSharePercent: 0,
      },
      suggestions: [],
      availableMonths: [],
    };
  }

  const allMonths: ReportMonth[] = data.map((row: any) => ({
    monthLabel: row.month ?? 'Unknown month',
    electricityKwh: Number(row.electricity_kw ?? 0),
    fuelLitres: Number(row.fuel_liters ?? 0),
    refrigerantKg: Number(row.refrigerant_kg ?? 0),
    totalCo2eKg: Number(row.total_co2e ?? 0),
  }));

  let months: ReportMonth[];

  if (period === 'custom') {
    months = applyCustomRange(allMonths, customStart, customEnd);
  } else {
    months = applyFixedPeriod(allMonths, period);
  }

  const totalElecFactor = months.reduce(
    (s, m) => s + m.electricityKwh * EF_GRID_ELECTRICITY_KG_PER_KWH,
    0
  );
  const totalFuelFactor = months.reduce(
    (s, m) => s + m.fuelLitres * EF_GENERIC_ROAD_FUEL_KG_PER_LITRE,
    0
  );
  const totalRefFactor = months.reduce(
    (s, m) => s + m.refrigerantKg * EF_GENERIC_HFC_REFRIGERANT_KG_PER_KG,
    0
  );

  const denom = totalElecFactor + totalFuelFactor + totalRefFactor || 1;

  const breakdownBySource = {
    electricitySharePercent: Math.round((totalElecFactor / denom) * 1000) / 10,
    fuelSharePercent: Math.round((totalFuelFactor / denom) * 1000) / 10,
    refrigerantSharePercent: Math.round((totalRefFactor / denom) * 1000) / 10,
  };

  const suggestions: string[] = [];
  if (breakdownBySource.electricitySharePercent > 40) {
    suggestions.push(
      'Electricity use is a significant driver. Consider LED lighting, higher AC set points and better controls.'
    );
  }
  if (breakdownBySource.fuelSharePercent > 25) {
    suggestions.push(
      'Fuel usage is high. Review vehicle routing, idling and driving behaviour.'
    );
  }
  if (breakdownBySource.refrigerantSharePercent > 10) {
    suggestions.push(
      'Refrigerant leakage has major impact. Schedule AC leak checks and servicing.'
    );
  }

  const availableMonths = Array.from(
    new Set(allMonths.map((m) => m.monthLabel))
  );

  return {
    periodLabel: labelForPeriod(period, customStart, customEnd),
    months,
    breakdownBySource,
    suggestions,
    availableMonths,
  };
}

interface ViewEmissionsPageProps {
  searchParams?: {
    period?: string;
    start?: string;
    end?: string;
  };
}

export default async function ViewEmissionsPage({
  searchParams,
}: ViewEmissionsPageProps) {
  const rawPeriod = (searchParams?.period ?? 'all') as PeriodKey;
  const period: PeriodKey = ['1m', '3m', '6m', '12m', 'all', 'custom'].includes(
    rawPeriod
  )
    ? rawPeriod
    : 'all';

  const customStart = searchParams?.start ?? null;
  const customEnd = searchParams?.end ?? null;

  const report = await getEmissionsReport(period, customStart, customEnd);
  const {
    months,
    breakdownBySource,
    suggestions,
    periodLabel,
    availableMonths,
  } = report;

  const hasData = months.length > 0;
  const totalCo2eKg = months.reduce((s, m) => s + m.totalCo2eKg, 0);
  const avg = hasData ? totalCo2eKg / months.length : 0;
  const latest = months[months.length - 1] ?? {
    monthLabel: '-',
    totalCo2eKg: 0,
  };

  const totalElecActivity = months.reduce((s, m) => s + m.electricityKwh, 0);
  const totalFuelActivity = months.reduce((s, m) => s + m.fuelLitres, 0);
  const totalRefActivity = months.reduce((s, m) => s + m.refrigerantKg, 0);

  const { electricitySharePercent, fuelSharePercent, refrigerantSharePercent } =
    breakdownBySource;

  const hotspot =
    refrigerantSharePercent >= fuelSharePercent &&
    refrigerantSharePercent >= electricitySharePercent
      ? 'Refrigerant'
      : fuelSharePercent >= electricitySharePercent
      ? 'Fuel'
      : 'Electricity';

  const periodOptions: { key: PeriodKey; label: string }[] = [
    { key: '1m', label: '1M' },
    { key: '3m', label: '3M' },
    { key: '6m', label: '6M' },
    { key: '12m', label: '12M' },
    { key: 'all', label: 'All' },
  ];

  const defaultStart =
    customStart && availableMonths.includes(customStart)
      ? customStart
      : availableMonths[0] ?? '';
  const defaultEnd =
    customEnd && availableMonths.includes(customEnd)
      ? customEnd
      : availableMonths[availableMonths.length - 1] ?? '';

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
        {/* Header with top-right actions */}
        <section className="rounded-xl bg-white border p-6 shadow">
          <div className="flex justify-between items-start gap-3 flex-wrap">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                Emissions report
              </p>
              <h1 className="text-2xl font-semibold text-slate-900 mt-1">
                Your Emissions
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Reporting period:{' '}
                <span className="font-medium">{periodLabel}</span>
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap justify-end">
              {/* PDF download button (client-side) */}
              <DownloadReportButton
                periodLabel={periodLabel}
                months={months}
                totalElec={totalElecActivity}
                totalFuel={totalFuelActivity}
                totalRef={totalRefActivity}
                totalCo2e={totalCo2eKg}
              />
              <Link
                href="/dashboard/emissions"
                className="h-[32px] px-3 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center"
              >
                + Add emission
              </Link>
              <Link
                href="/dashboard"
                className="text-xs underline text-slate-600"
              >
                ← Back to dashboard
              </Link>
            </div>
          </div>

          {/* Quick view buttons */}
          <div className="mt-4 flex flex-wrap gap-2 text-xs items-center">
            <span className="text-slate-500 mr-1">Quick view:</span>
            {periodOptions.map((opt) => {
              const active = opt.key === period;
              return (
                <Link
                  key={opt.key}
                  href={`/dashboard/emissions/view-emissions?period=${opt.key}`}
                  className={
                    active
                      ? 'px-3 py-1 rounded-full bg-slate-900 text-white'
                      : 'px-3 py-1 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-900 hover:text-white'
                  }
                >
                  {opt.label}
                </Link>
              );
            })}
          </div>

          {/* Custom range selector */}
          {availableMonths.length > 0 && (
            <form
              method="GET"
              action="/dashboard/emissions/view-emissions"
              className="mt-4 flex flex-wrap items-center gap-3 text-xs"
            >
              <input type="hidden" name="period" value="custom" />
              <span className="text-slate-500">Custom range:</span>
              <select
                name="start"
                defaultValue={defaultStart}
                className="border rounded-full px-3 py-1 bg-white"
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <span>to</span>
              <select
                name="end"
                defaultValue={defaultEnd}
                className="border rounded-full px-3 py-1 bg-white"
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 py-1 rounded-full bg-slate-900 text-white"
              >
                Apply
              </button>
            </form>
          )}
        </section>

        {!hasData ? (
          <section className="rounded-xl bg-white border p-8 text-center shadow">
            <p className="text-sm font-medium text-slate-800">
              No data available.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Add some activity from your dashboard to generate your first
              report.
            </p>
          </section>
        ) : (
          <>
            {/* Summary + trend */}
            <section className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-5">
                <div className="grid sm:grid-cols-3 gap-5">
                  {/* Total CO₂ */}
                  <article className="rounded-xl bg-white border p-6 shadow">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                      Total CO₂e
                    </p>
                    <p className="text-3xl font-semibold mt-3">
                      {formatKg(totalCo2eKg)}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Across {months.length} reported months.
                    </p>
                  </article>

                  {/* Latest month */}
                  <article className="rounded-xl bg-white border p-6 shadow">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                      Latest month
                    </p>
                    <p className="text-sm font-medium mt-2">
                      {latest.monthLabel}
                    </p>
                    <p className="text-xl font-semibold mt-1">
                      {formatTonnes(latest.totalCo2eKg)}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Avg: {avg.toFixed(1)} kg/month
                    </p>
                  </article>

                  {/* Main hotspot */}
                  <article className="rounded-xl bg-white border p-6 shadow">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                      Main hotspot
                    </p>
                    <p className="text-lg font-medium mt-2">{hotspot}</p>
                    <p className="text-[11px] text-slate-500">
                      Electricity: {electricitySharePercent}% · Fuel:{' '}
                      {fuelSharePercent}% · Refrigerant:{' '}
                      {refrigerantSharePercent}%
                    </p>
                  </article>
                </div>

                {/* Trend list */}
                <article className="rounded-xl bg-white border p-6 shadow">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Trend by month (CO₂e)
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {months.map((m) => {
                      const max = Math.max(...months.map((x) => x.totalCo2eKg));
                      const width = max > 0 ? (m.totalCo2eKg / max) * 100 : 0;

                      return (
                        <li
                          key={m.monthLabel}
                          className="flex items-center gap-4 justify-between"
                        >
                          <div className="flex-1">
                            <p className="text-xs font-medium">
                              {m.monthLabel}
                            </p>
                            <div className="mt-1 h-2 w-full bg-slate-200 rounded">
                              <div
                                className="h-2 bg-blue-600 rounded"
                                style={{ width: `${width}%` }}
                              />
                            </div>
                          </div>
                          <span className="text-xs font-semibold">
                            {formatKg(m.totalCo2eKg)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </article>
              </div>

              {/* Sidebar: breakdown + suggestions */}
              <div className="space-y-5">
                <article className="rounded-xl bg-white border p-6 shadow">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Emissions breakdown
                  </h2>
                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span>Electricity</span>
                      <span>{electricitySharePercent}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fuel</span>
                      <span>{fuelSharePercent}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Refrigerant</span>
                      <span>{refrigerantSharePercent}%</span>
                    </div>
                  </div>
                </article>

                <article className="rounded-xl bg-white border p-6 shadow">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Suggested actions
                  </h2>
                  {suggestions.length === 0 ? (
                    <p className="text-xs text-slate-600 mt-2">
                      Add more data to see tailored reduction ideas.
                    </p>
                  ) : (
                    <ul className="list-disc pl-5 mt-2 text-xs space-y-1">
                      {suggestions.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  )}
                </article>
              </div>
            </section>

            {/* Full history table */}
            <section className="rounded-xl bg-white border p-6 shadow">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                All emissions (full history for selected period)
              </h2>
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
          </>
        )}
      </div>
    </main>
  );
}
