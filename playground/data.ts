export interface Employee {
  id: number;
  name: string;
  email: string;
  department: string;
  salary: number;
  startDate: Date;
  remote: boolean;
  rating: number | null;
}

const first = ['Ada', 'Grace', 'Alan', 'Linus', 'Margaret', 'Ken', 'Barbara', 'Dennis', 'Frances', 'Guido', 'Radia', 'Tim'];
const last = ['Lovelace', 'Hopper', 'Turing', 'Torvalds', 'Hamilton', 'Thompson', 'Liskov', 'Ritchie', 'Allen', 'van Rossum', 'Perlman', 'Berners-Lee'];
const departments = ['Engineering', 'Design', 'Sales', 'Support', 'Finance', 'Marketing'];

// Deterministic PRNG so the demo looks the same on every load.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeEmployees(count: number): Employee[] {
  const rand = mulberry32(42);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!;
  return Array.from({ length: count }, (_, i) => {
    const f = pick(first);
    const l = pick(last);
    return {
      id: i + 1,
      name: `${f} ${l}`,
      email: `${f}.${l}`.toLowerCase().replace(/\s/g, '') + `${i}@example.com`,
      department: pick(departments),
      salary: Math.round(50_000 + rand() * 150_000),
      startDate: new Date(2012 + Math.floor(rand() * 13), Math.floor(rand() * 12), 1 + Math.floor(rand() * 28)),
      remote: rand() > 0.5,
      rating: rand() > 0.15 ? Math.round(rand() * 50) / 10 : null,
    };
  });
}
