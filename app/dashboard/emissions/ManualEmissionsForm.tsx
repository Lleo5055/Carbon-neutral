'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabaseClient';

export default function ManualEmissionsForm() {
  const router = useRouter();
  const [month, setMonth] = useState('');
  const [electricity, setElectricity] = useState('');
  const [fuel, setFuel] = useState('');
  const [refrigerant, setRefrigerant] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
      alert('You are not logged in.');
      setLoading(false);
      return;
    }

    const electricityNum = Number(electricity) || 0;
    const fuelNum = Number(fuel) || 0;
    const refrigerantNum = Number(refrigerant) || 0;

    // same simple CO2e logic as before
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
      setLoading(false);
      return;
    }

    setLoading(false);
    router.push('/dashboard/view-emissions');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block font-semibold mb-1">Month</label>
        <input
          type="text"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="border border-slate-300 rounded px-3 py-2 w-full"
          placeholder="e.g. January 2025"
        />
      </div>

      <div>
        <label className="block font-semibold mb-1">Electricity (kWh)</label>
        <input
          type="number"
          value={electricity}
          onChange={(e) => setElectricity(e.target.value)}
          className="border border-slate-300 rounded px-3 py-2 w-full"
          placeholder="Monthly electricity usage"
        />
      </div>

      <div>
        <label className="block font-semibold mb-1">Fuel (litres)</label>
        <input
          type="number"
          value={fuel}
          onChange={(e) => setFuel(e.target.value)}
          className="border border-slate-300 rounded px-3 py-2 w-full"
          placeholder="Litres of petrol / diesel"
        />
      </div>

      <div>
        <label className="block font-semibold mb-1">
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
        disabled={loading}
        className="bg-slate-900 text-white w-full py-3 rounded-lg font-semibold hover:bg-slate-800 disabled:opacity-60"
      >
        {loading ? 'Saving…' : 'Save emissions'}
      </button>
    </form>
  );
}
