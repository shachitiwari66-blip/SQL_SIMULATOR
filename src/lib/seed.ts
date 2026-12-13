import type { Database, SqlJsStatic } from 'sql.js';
import { DDL } from './schema';

// mulberry32: tiny seeded random generator, so every student gets identical data.
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const day = (iso: string) => Date.parse(iso) / DAY;
const iso = (d: number) => new Date(d * DAY).toISOString().slice(0, 10);

const FIRST = 'Aarav Aditi Ananya Arjun Diya Ishaan Kabir Kavya Meera Neha Nikhil Pooja Priya Rahul Riya Rohan Saanvi Sameer Sneha Tanvi Varun Vikram Zoya Farhan Gurpreet Joseph Lakshmi Imran Maria Dev'.split(' ');
const LAST = 'Sharma Verma Iyer Nair Reddy Gupta Mehta Singh Khan Das Patel Joshi Menon Bose Kulkarni Fernandes Chopra Rao Mishra Pillai'.split(' ');
const CITIES = ['Mumbai', 'Delhi', 'Bengaluru', 'Pune', 'Chennai', 'Hyderabad', 'Kolkata', 'Jaipur'];
const CATALOG: [string, number, number, string[]][] = [
  // category, min price, max price, nouns
  ['Electronics', 800, 30000, ['Wireless Earbuds', 'Bluetooth Speaker', 'Smart Watch', 'Power Bank', 'Wireless Mouse']],
  ['Home & Kitchen', 300, 9000, ['Mixer Grinder', 'Water Bottle', 'Pressure Cooker', 'Table Lamp', 'Cookware Set']],
  ['Fashion', 250, 4000, ['Cotton Kurta', 'Denim Jacket', 'Running Shoes', 'Backpack', 'Silk Scarf']],
  ['Beauty', 150, 2500, ['Face Serum', 'Sunscreen', 'Hair Oil', 'Lip Balm', 'Body Lotion']],
  ['Books', 150, 1200, ['Cookbook', 'Mystery Novel', 'Biography', 'Puzzle Book', 'Study Guide']],
  ['Sports', 300, 8000, ['Yoga Mat', 'Cricket Bat', 'Dumbbell Set', 'Football', 'Wireless Tracker']],
  ['Toys', 200, 3500, ['Building Blocks', 'Board Game', 'Soft Toy', 'Remote Car', 'Art Kit']],
  ['Grocery', 80, 900, ['Basmati Rice', 'Green Tea', 'Dry Fruit Box', 'Coffee Beans', 'Honey Jar']],
];
const BRANDS = ['Nova', 'Zen', 'Urban'];
const DEPARTMENTS: [string, string][] = [
  ['Leadership', 'Mumbai'], ['Data', 'Bengaluru'], ['Marketing', 'Mumbai'], ['Finance', 'Mumbai'],
  ['Operations', 'Pune'], ['Engineering', 'Bengaluru'], ['Customer Support', 'Pune'], ['Legal', 'Delhi'],
];

export function buildDatabase(SQL: SqlJsStatic): Database {
  const db = new SQL.Database();
  const random = rng(20261215);
  const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];
  const chance = (p: number) => random() < p;
  const insert = (table: string, rows: (string | number | null)[][]) => {
    const stmt = db.prepare(`INSERT INTO ${table} VALUES (${rows[0].map(() => '?').join(',')})`);
    for (const row of rows) stmt.run(row);
    stmt.free();
  };
  const messyCase = (s: string) => (chance(0.85) ? s : chance(0.5) ? s.toLowerCase() : s.toUpperCase());

  db.run(DDL);
  db.run('BEGIN');

  insert('departments', DEPARTMENTS.map(([name, location], i) => [i + 1, name, location]));

  // Employee 1 is the CEO, 2-7 head departments 2-7 (Legal stays empty on purpose).
  const employees = [];
  for (let id = 1; id <= 60; id++) {
    const dept = id === 1 ? 1 : id <= 7 ? id : int(2, 7);
    const manager = id === 1 ? null : id <= 7 ? 1 : dept;
    const title = id === 1 ? 'CEO' : id <= 7 ? 'Department Head' : pick(['Associate', 'Senior Associate', 'Specialist']);
    const salary = (id === 1 ? 6000 : id <= 7 ? int(1500, 2400) : int(500, 2200)) * 1000;
    employees.push([id, `${pick(FIRST)} ${pick(LAST)}`, dept, manager, title, salary, iso(int(day('2019-01-01'), day('2026-06-30')))]);
  }
  insert('employees', employees);

  insert('categories', CATALOG.map(([name], i) => [i + 1, name]));

  const products: (string | number)[][] = [];
  CATALOG.forEach(([, min, max, nouns], c) => {
    for (const noun of nouns)
      for (const brand of BRANDS) {
        const price = int(min / 10, max / 10) * 10 - 1;
        products.push([products.length + 1, `${brand} ${noun}`, c + 1, price, Math.round(price * (0.45 + random() * 0.3)), iso(int(day('2024-01-01'), day('2024-12-31'))), chance(0.9) ? 1 : 0]);
      }
  });
  insert('products', products);
  const sellable = products.slice(0, -6); // the last 6 never sell

  const customers: (string | number | null)[][] = [];
  for (let id = 1; id <= 800; id++) {
    const first = pick(FIRST);
    const last = pick(LAST);
    customers.push([
      id, `${first} ${last}`,
      chance(0.06) ? null : `${first}.${last}${id}@example.com`.toLowerCase(),
      chance(0.1) ? null : `9${int(100000000, 999999999)}`,
      messyCase(pick(CITIES)),
      iso(int(day('2024-07-01'), day('2026-11-15'))),
    ]);
  }
  // Duplicate accounts: same person signed up again, email typed in capitals.
  const originals = customers.filter((c) => c[2] !== null);
  for (let id = 801; id <= 820; id++) {
    const [, name, email, phone, city] = originals[(id - 801) * 17];
    customers.push([id, name, String(email).toUpperCase(), phone, messyCase(String(city)), iso(int(day('2026-11-16'), day('2026-12-01')))]);
  }
  insert('customers', customers);

  const campaigns = [
    ['New Year Sale', 'Email', '2025-01-01', '2025-01-20'], ['Holi Splash', 'Social', '2025-03-01', '2025-03-20'],
    ['Summer Deals', 'Search', '2025-05-01', '2025-05-31'], ['Monsoon Madness', 'Social', '2025-07-01', '2025-07-31'],
    ['Festive Bonanza', 'TV', '2025-10-01', '2025-11-05'], ['Year End Clearance', 'Email', '2025-12-10', '2025-12-31'],
    ['Republic Day Sale', 'Search', '2026-01-20', '2026-02-05'], ['Spring Refresh', 'Influencer', '2026-03-01', '2026-03-31'],
    ['Back to School', 'Social', '2026-06-01', '2026-06-30'], ['Independence Offer', 'Email', '2026-08-01', '2026-08-20'],
    ['Diwali Dhamaka', 'TV', '2026-10-15', '2026-11-15'], ['Black Friday', 'Search', '2026-11-20', '2026-11-30'],
  ];
  insert('marketing_campaigns', campaigns.map((c, i) => [i + 1, ...c, int(2, 30) * 50000]));

  const orders: (string | number | null)[][] = [];
  const items: (string | number)[][] = [];
  const payments: (string | number)[][] = [];
  const returns: (string | number | null)[][] = [];
  const lastDay = day('2026-12-14');
  // Customers 741-800 never order; squaring the random number makes some customers regulars.
  const buyers = customers.filter((c) => Number(c[0]) <= 740 || Number(c[0]) > 800);
  const dates = Array.from({ length: 3000 }, () => int(day('2025-01-01'), lastDay)).sort((a, b) => a - b);
  for (let id = 1; id <= 3000; id++) {
    const date = dates[id - 1];
    let buyer;
    do buyer = buyers[Math.floor(random() ** 1.6 * buyers.length)];
    while (day(String(buyer[5])) > date);
    const status = chance(0.08) ? 'cancelled' : date > lastDay - 3 ? 'processing' : date > lastDay - 8 ? 'shipped' : 'delivered';
    const live = campaigns.findIndex((c) => date >= day(c[2]) && date <= day(c[3]));
    orders.push([id, buyer[0], iso(date), status, live >= 0 && chance(0.7) ? live + 1 : null]);

    let total = 0;
    const lines = [];
    for (let n = chance(0.3) ? 1 : int(2, 3); n > 0; n--) {
      const product = pick(sellable);
      const line = [items.length + 1, id, product[0], chance(0.75) ? 1 : int(2, 3), Number(product[3])];
      items.push(line as number[]);
      lines.push(line as number[]);
      total += Number(line[3]) * Number(line[4]);
    }

    const method = messyCase(pick(['UPI', 'UPI', 'Card', 'Card', 'NetBanking', 'Wallet', 'COD']));
    if (status !== 'cancelled') payments.push([payments.length + 1, id, method, total, 'success', iso(date)]);
    else if (chance(0.6)) payments.push([payments.length + 1, id, method, total, chance(0.5) ? 'failed' : 'refunded', iso(date)]);

    let returned = false;
    if (status === 'delivered')
      for (const [itemId, , , qty, price] of lines)
        if (chance(0.06)) {
          returned = true;
          returns.push([returns.length + 1, itemId, iso(Math.min(date + int(3, 20), lastDay)),
            chance(0.1) ? null : pick(['Damaged', 'Wrong item', 'Size issue', 'Not as described', 'Changed mind']),
            chance(0.8) ? qty * price : Math.round(qty * price * 0.5)]);
        }

    // Gateway glitch: the same payment logged twice (never on returned orders).
    if (status === 'delivered' && !returned && chance(0.015)) {
      const last = payments[payments.length - 1];
      payments.push([payments.length + 1, ...last.slice(1)]);
    }
  }
  insert('orders', orders);
  insert('order_items', items);
  insert('payments', payments);
  insert('returns', returns);

  db.run('COMMIT');
  return db;
}
