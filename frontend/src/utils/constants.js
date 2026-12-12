export const FOOD_CATEGORIES = [
  'Fruits',
  'Vegetables',
  'Dairy Products',
  'Meat',
  'Seafood',
  'Bakery Products',
  'Other Perishable Foods',
];

export const BATCH_UNITS = ['kg', 'litres', 'pieces', 'boxes'];

export const BATCH_STATUSES = [
  'Still in Storage',
  'Partially Dispatched',
  'Dispatched',
  'Spoiled',
];

export const CATEGORY_HINTS = {
  Fruits: { temp: '2–10°C', humidity: '85–95%', shelfLife: '7–21 days' },
  Vegetables: { temp: '1–8°C', humidity: '85–95%', shelfLife: '5–18 days' },
  'Dairy Products': { temp: '1–4°C', humidity: '70–85%', shelfLife: '5–14 days' },
  Meat: { temp: '-1–3°C', humidity: '75–85%', shelfLife: '3–10 days' },
  Seafood: { temp: '-2–2°C', humidity: '80–95%', shelfLife: '2–6 days' },
  'Bakery Products': { temp: '15–24°C', humidity: '45–65%', shelfLife: '3–10 days' },
  'Other Perishable Foods': { temp: '2–12°C', humidity: '60–80%', shelfLife: '7–25 days' },
};

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
