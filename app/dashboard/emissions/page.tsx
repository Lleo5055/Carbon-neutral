'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabaseClient';

type UploadState = 'idle' | 'parsing' | 'uploading' | 'done' | 'error';

export default function EmissionsPage() {
  const router = useRouter();

  // tab: "manual" | "csv" | "ai"
  const [mode, setMode] = useState<'manual' | 'csv' | 'ai'>('manual');

  // shared manual form state
  const [month, setMonth] = useState('');
  const [electricity, setElectricity] = useState('');
  const [fuel, setFuel] = useState('');
  const [refrigerant, setRefrigerant] = useState('');
  const [savingManual, setSavingManual] = useState(false);

  // CSV import state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvUploading, setCsvUploading] = useState(false);

  // AI import state (stub)
  const [docType, setDocType] = useState('electricity');
  const [invoiceMonth, setInvoiceMonth] = useState('');
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>('idle');

  // ---------- manual save ----------
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingManual(true);

    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
      alert('You are not logged in.');
      setSavingManual(false);
      return;
    }

    const electricityNum = Number(electricity) || 0;
    const fuelNum = Number(fuel) || 0;
    const refrigerantNum = Number(refrigerant) || 0;

    const total_co2e =
      electricityNum * 0.4 + fuelNum * 2.3 + refrigerantNum * 1300;

    const { error } = await supabase.from('emissions').insert([
      {
        user_id: user.id,
        month,
        electricity_kw: electricityNum,
        fuel_liters: fuelNum,
        refrigerant_kg: refrigerantNum,
        total_co2e,
      },
    ]);

    if (error) {
      console.error(error);
      alert('Error saving emissions');
      setSavingManual(false);
      return;
    }

    setSavingManual(false);
    router.push('/dashboard/view-emissions');
  };

  // ---------- CSV upload (very simple stub – expects proper columns) ----------
  const handleCsvImport = async () => {
    if (!csvFile) {
      alert('Please choose a CSV file first.');
      return;
    }

    setCsvUploading(true);

    try {
      const text = await csvFile.text();
      const rows = text
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);

      // very basic CSV parse expecting:
      // month,electricity_kwh,fuel_liters,refrigerant_kg
      const [headerLine, ...dataLines] = rows;
      const headers = headerLine.split(',').map((h) => h.trim());

      const monthIdx = headers.indexOf('month');
      const elecIdx = headers.indexOf('electricity_kwh');
      const fuelIdx = headers.indexOf('fuel_liters');
      const refIdx = headers.indexOf('refrigerant_kg');

      if (
        monthIdx === -1 ||
        elecIdx === -1 ||
        fuelIdx === -1 ||
        refIdx === -1
      ) {
        alert(
          'CSV must have columns: month,electricity_kwh,fuel_liters,refrigerant_kg'
        );
        setCsvUploading(false);
        return;
      }

      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      if (!user) {
        alert('You are not logged in.');
        setCsvUploading(false);
        return;
      }

      const insertRows = dataLines.map((line) => {
        const cols = line.split(',').map((c) => c.trim());
        const electricityNum = Number(cols[elecIdx]) || 0;
        const fuelNum = Number(cols[fuelIdx]) || 0;
        const refrigerantNum = Number(cols[refIdx]) || 0;

        const total_co2e =
          electricityNum * 0.4 + fuelNum * 2.3 + refrigerantNum * 1300;

        return {
          user_id: user.id,
          month: cols[monthIdx],
          electricity_kw: electricityNum,
          fuel_liters: fuelNum,
          refrigerant_kg: refrigerantNum,
          total_co2e,
        };
      });

      const { error } = await supabase.from('emissions').insert(insertRows);
      if (error) {
        console.error(error);
        alert('Error importing CSV');
        setCsvUploading(false);
        return;
      }

      setCsvUploading(false);
      router.push('/dashboard/view-emissions');
    } catch (err) {
      console.error(err);
      alert('Could not read CSV file');
      setCsvUploading(false);
    }
  };

  // ---------- AI invoice upload (stub) ----------
  const handleInvoiceUpload = async () => {
    if (!invoiceFile) {
      alert('Please choose a file first.');
      return;
    }

    setUploadState('parsing');

    // For now this is just a UX stub. You’d plug in your AI parser here.
    setTimeout(() => {
      setUploadState('done');
      alert(
        'This is a stub: in a real version, we would parse this invoice and pre-fill the manual form.'
      );
      setUploadState('idle');
    }, 1500);
  };

  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-md p-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Add emissions</h1>
            <p className="text-slate-600">
              Enter your monthly data manually or import from invoices.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            ← Back to dashboard
          </Link>
        </div>

        {/* TABS */}
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 mb-6 overflow-hidden text-sm">
          <button
            onClick={() => setMode('manual')}
            className={`px-4 py-2 ${
              mode === 'manual'
                ? 'bg-white text-slate-900 border-r border-slate-200 font-semibold'
                : 'text-slate-600 border-r border-slate-200'
            }`}
          >
            Manual entry
          </button>
          <button
            onClick={() => setMode('csv')}
            className={`px-4 py-2 ${
              mode === 'csv'
                ? 'bg-white text-slate-900 border-r border-slate-200 font-semibold'
                : 'text-slate-600 border-r border-slate-200'
            }`}
          >
            Import from CSV
          </button>
          <button
            onClick={() => setMode('ai')}
            className={`px-4 py-2 ${
              mode === 'ai'
                ? 'bg-white text-slate-900 font-semibold'
                : 'text-slate-600'
            }`}
          >
            Import invoices (AI)
          </button>
        </div>

        {/* CONTENT */}
        {mode === 'manual' && (
          <form onSubmit={handleManualSubmit} className="space-y-4 mt-2">
            <div>
              <label className="block font-semibold mb-1 text-sm">Month</label>
              <input
                type="text"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="border border-slate-300 rounded px-3 py-2 w-full"
                placeholder="e.g. January 2025"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-sm">
                Electricity (kWh)
              </label>
              <input
                type="number"
                value={electricity}
                onChange={(e) => setElectricity(e.target.value)}
                className="border border-slate-300 rounded px-3 py-2 w-full"
                placeholder="Monthly electricity usage"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-sm">
                Fuel (litres)
              </label>
              <input
                type="number"
                value={fuel}
                onChange={(e) => setFuel(e.target.value)}
                className="border border-slate-300 rounded px-3 py-2 w-full"
                placeholder="Litres of petrol / diesel"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-sm">
                Refrigerant leakage (kg)
              </label>
              <input
                type="number"
                value={refrigerant}
                onChange={(e) => setRefrigerant(e.target.value)}
                className="border border-slate-300 rounded px-3 py-2 w-full"
                placeholder="Leakage in kg (if any)"
              />
            </div>

            <button
              type="submit"
              disabled={savingManual}
              className="bg-slate-900 text-white w-full py-3 rounded-lg font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {savingManual ? 'Saving…' : 'Save emissions'}
            </button>
          </form>
        )}

        {mode === 'csv' && (
          <div className="mt-2 space-y-4">
            <p className="text-sm text-slate-600">
              Upload a CSV with columns:{' '}
              <code className="bg-slate-100 px-1 rounded">
                month,electricity_kwh,fuel_liters,refrigerant_kg
              </code>
              . We&apos;ll convert it into monthly emissions using the same
              emission factors as manual entry.
            </p>

            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
              className="block text-sm"
            />

            <button
              onClick={handleCsvImport}
              disabled={csvUploading}
              className="mt-2 bg-slate-900 text-white px-4 py-2 rounded-lg font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {csvUploading ? 'Importing…' : 'Import invoices'}
            </button>
          </div>
        )}

        {mode === 'ai' && (
          <div className="mt-2 space-y-4">
            <p className="text-sm text-slate-600">
              Upload a DEWA / ADDC bill or fuel receipt and we&apos;ll (later)
              use AI to pre-fill the emissions form for you. For now this is a
              demo stub.
            </p>

            <div>
              <label className="block text-sm font-semibold mb-1">
                Document type
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="border border-slate-300 rounded px-3 py-2 w-full text-sm"
              >
                <option value="electricity">
                  Electricity bill (DEWA / ADDC)
                </option>
                <option value="fuel">Fuel receipt</option>
                <option value="other">Other invoice / utility</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">
                Month on the invoice (optional)
              </label>
              <input
                type="text"
                value={invoiceMonth}
                onChange={(e) => setInvoiceMonth(e.target.value)}
                className="border border-slate-300 rounded px-3 py-2 w-full text-sm"
                placeholder="e.g. January 2025"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">
                Upload file
              </label>
              <input
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setInvoiceFile(e.target.files?.[0] || null)}
                className="block text-sm"
              />
              <p className="text-xs text-slate-500 mt-1">
                PDFs or images of DEWA / ADDC bills or fuel receipts.
              </p>
            </div>

            <button
              onClick={handleInvoiceUpload}
              disabled={uploadState !== 'idle'}
              className="bg-slate-900 text-white px-4 py-2 rounded-lg font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {uploadState === 'idle'
                ? 'Run AI parser (stub)'
                : uploadState === 'parsing'
                ? 'Parsing…'
                : uploadState === 'uploading'
                ? 'Uploading…'
                : uploadState === 'done'
                ? 'Done'
                : 'Error'}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
