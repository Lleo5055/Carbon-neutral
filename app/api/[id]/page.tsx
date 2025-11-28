// app/dashboard/emissions/[id]/page.tsx
import React from 'react';
import Link from 'next/link';
import { supabase } from '../../../../lib/supabaseClient';

export const dynamic = 'force-dynamic';

type EmissionRow = {
  id: string;
  month: string | null;
  electricity_kw: number | null;
  fuel_liters: number | null;
  refrigerant_kg: number | null;
  total_co2e: number | null;
  refrigerant_gwp_used?: number | null;
  refrigerant_type?: string | null;
};

interface EmissionRecordPageProps {
  params: { id: string };
}

export default async function EmissionRecordPage({
  params,
}: EmissionRecordPageProps) {
  const { id } = params;

  const { data, error } = await supabase
    .from('emissions')
    .select('*')
    .eq('id', id)
    .maybeSingle<EmissionRow>();

  if (error || !data) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center">
        <div className="max-w-lg mx-auto p-6 bg-white rounded-xl border shadow space-y-4">
          <h1 className="text-lg font-semibold text-slate-900">
            Could not load this emission record
          </h1>
          <p className="text-sm text-slate-600">
            {error?.message ??
              'This record was not found in the emissions table.'}
          </p>
          <div className="flex gap-3 text-xs flex-wrap">
            <Link
              href="/dashboard/emissions/view-emissions"
              className="rounded-full bg-slate-900 text-white px-4 py-2"
            >
              ← Back to emissions report
            </Link>
            <Link
              href="/dashboard"
              className="rounded-full border border-slate-300 px-4 py-2 text-slate-700"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const total = data.total_co2e ?? 0;

  return (
    <main className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-3xl mx-auto px-4 space-y-6">
        {/* Header */}
        <section className="rounded-xl bg-white border p-6 shadow space-y-2">
          <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
            Emission record
          </p>
          <h1 className="text-2xl font-semibold text-slate-900">
            {data.month ?? 'Emission entry'}
          </h1>
          <p className="text-sm text-slate-600">
            Record ID: <span className="font-mono text-xs">{data.id}</span>
          </p>
        </section>

        {/* Details */}
        <section className="rounded-xl bg-white border p-6 shadow space-y-4 text-sm">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500">Electricity (kWh)</p>
              <p className="font-medium">{data.electricity_kw ?? 0}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Fuel (litres)</p>
              <p className="font-medium">{data.fuel_liters ?? 0}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Refrigerant (kg)</p>
              <p className="font-medium">{data.refrigerant_kg ?? 0}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total CO₂e (kg)</p>
              <p className="font-medium">{total.toLocaleString()}</p>
            </div>
          </div>

          {(data.refrigerant_type || data.refrigerant_gwp_used) && (
            <div className="border-t pt-4 mt-2 text-xs text-slate-600 space-y-1">
              {data.refrigerant_type && (
                <p>
                  Refrigerant type:{' '}
                  <span className="font-medium">{data.refrigerant_type}</span>
                </p>
              )}
              {data.refrigerant_gwp_used && (
                <p>
                  GWP used:{' '}
                  <span className="font-medium">
                    {data.refrigerant_gwp_used}
                  </span>
                </p>
              )}
            </div>
          )}
        </section>

        {/* Navigation */}
        <section className="flex gap-3 text-xs flex-wrap">
          <Link
            href="/dashboard/emissions/view-emissions"
            className="rounded-full bg-slate-900 text-white px-4 py-2"
          >
            ← Back to emissions report
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full border border-slate-300 px-4 py-2 text-slate-700"
          >
            Back to dashboard
          </Link>
        </section>
      </div>
    </main>
  );
}
