// lib/emissionFactors.ts

// -----------------------------
// Core emission factors (UAE-aligned placeholders)
// -----------------------------

// UAE grid electricity – around 0.41–0.43 tCO2e/MWh for Abu Dhabi / Dubai.
// => ~0.42 kg CO2e per kWh.
export const EF_GRID_ELECTRICITY_KG_PER_KWH = 0.42;

// Road fuel – blended petrol/diesel.
// Typical guidance ranges ~2.4–3.1 kg CO2e per litre.
// We use 2.7 kg CO2e/L as an internally consistent default.
export const EF_GENERIC_ROAD_FUEL_KG_PER_LITRE = 2.7;

// Refrigerants – IPCC AR4 100-year GWPs for common gases.
export const REFRIGERANT_GWP: Record<string, number> = {
  R410A: 2088,
  R134A: 1430,
  R407C: 1774,
  R404A: 3922,
  GENERIC_HFC: 1300, // fallback for “unknown HFC”
};

// --------------------------------------------
// Backwards compatibility
// --------------------------------------------
// Old dashboard code expected this constant:
// EF_GENERIC_HFC_REFRIGERANT_KG_PER_KG
// So we provide it here to avoid breaking imports.
export const EF_GENERIC_HFC_REFRIGERANT_KG_PER_KG = REFRIGERANT_GWP.GENERIC_HFC;

// --------------------------------------------
// Utilities
// --------------------------------------------

// Normalise dropdown value to a safe code for GWP lookup.
export function normaliseRefrigerantCode(value: string): string {
  if (!value) return 'GENERIC_HFC';

  const v = value.toUpperCase();
  if (v.startsWith('R410')) return 'R410A';
  if (v.startsWith('R134')) return 'R134A';
  if (v.startsWith('R407')) return 'R407C';
  if (v.startsWith('R404')) return 'R404A';

  return 'GENERIC_HFC';
}

// Calculate CO2e from kg of leaked refrigerant + gas code.
export function calcRefrigerantCo2e(
  kgLeak: number,
  refCodeRaw: string
): number {
  const code = normaliseRefrigerantCode(refCodeRaw);
  const gwp = REFRIGERANT_GWP[code] ?? REFRIGERANT_GWP.GENERIC_HFC;
  return kgLeak * gwp;
}

// Human-readable label for cards / PDFs.
export function getRefrigerantLabel(code: string | null): string {
  if (!code) return 'Not specified';

  const c = code.toUpperCase();
  switch (c) {
    case 'R410A':
      return 'R410A (split AC – common)';
    case 'R134A':
      return 'R134a (chillers / older systems)';
    case 'R407C':
      return 'R407C (comfort cooling)';
    case 'R404A':
      return 'R404A (cold rooms / refrigeration)';
    case 'GENERIC_HFC':
      return 'Generic HFC (not specified)';
    default:
      return code;
  }
}
