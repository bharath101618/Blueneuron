/**
 * Pond water-quality parameter definitions for shrimp aquaculture (Litopenaeus vannamei).
 * Field names match future FastAPI & PostgreSQL schema keys in English.
 */

export const WATER_PARAMETERS = [
  {
    key: 'ph',
    unit: 'pH',
    min: 0,
    max: 14,
    step: '0.1',
    placeholder: 'e.g. 7.8',
    optimalRange: '7.5 – 8.5',
  },
  {
    key: 'temperature',
    unit: '°C',
    min: 10,
    max: 45,
    step: '0.1',
    placeholder: 'e.g. 29.5',
    optimalRange: '26.0 – 32.0 °C',
  },
  {
    key: 'dissolved_oxygen',
    unit: 'mg/L',
    min: 0,
    max: 25,
    step: '0.1',
    placeholder: 'e.g. 5.6',
    optimalRange: '≥ 5.0 mg/L',
  },
  {
    key: 'tan',
    unit: 'mg/L',
    min: 0,
    max: 15,
    step: '0.01',
    placeholder: 'e.g. 0.15',
    optimalRange: '< 0.50 mg/L',
  },
  {
    key: 'nitrite',
    unit: 'mg/L',
    min: 0,
    max: 10,
    step: '0.01',
    placeholder: 'e.g. 0.08',
    optimalRange: '< 0.25 mg/L',
  },
  {
    key: 'salinity',
    unit: 'ppt',
    min: 0,
    max: 50,
    step: '0.1',
    placeholder: 'e.g. 16.0',
    optimalRange: '10.0 – 25.0 ppt',
  },
  {
    key: 'alkalinity',
    unit: 'mg/L CaCO3',
    min: 0,
    max: 500,
    step: '1',
    placeholder: 'e.g. 140',
    optimalRange: '100 – 200 mg/L CaCO3',
  },
];

export const INITIAL_WATER_FORM = WATER_PARAMETERS.reduce(
  (acc, param) => ({ ...acc, [param.key]: '' }),
  { pond_name: '' }
);
