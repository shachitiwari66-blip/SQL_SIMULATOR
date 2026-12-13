import type { Ticket } from './types';

export const level4: Ticket[] = [
  {
    id: 'L4-01', level: 4, from: 'ops', title: 'Clean up the city list',
    body: 'The city report is a mess: the same city shows up three ways. How many customers do we have per city? City written properly (like Mumbai) and the count.',
    skills: ['cleanup'],
    solution: 'SELECT UPPER(SUBSTR(city, 1, 1)) || LOWER(SUBSTR(city, 2)) AS city_name, COUNT(*) FROM customers GROUP BY city_name',
    alternates: ['SELECT UPPER(SUBSTR(city, 1, 1)) || LOWER(SUBSTR(city, 2)) AS city_name, COUNT(DISTINCT COALESCE(LOWER(email), customer_id)) FROM customers GROUP BY city_name'],
    assumption: 'Count account rows (counting each email once is also accepted).',
    traps: [{ sql: 'SELECT city, COUNT(*) FROM customers GROUP BY city', hint: 'The same city still appears in several spellings. Fix the case before grouping.' }],
    hints: ['Assumption to make: whether duplicate accounts count. Either is fine.', 'Build the proper spelling: UPPER(first letter) || LOWER(rest).', 'SELECT UPPER(SUBSTR(city,1,1)) || LOWER(SUBSTR(city,2)) AS city_name, COUNT(*) ... GROUP BY city_name'],
    explanation: 'Standardise text before grouping. || glues two pieces of text together.',
  },
  {
    id: 'L4-02', level: 4, from: 'finance', title: 'Money actually collected',
    body: 'The gateway sometimes logs a payment twice. What did we really collect in 2026, per method (lower case)? Successful payments only. Method and total.',
    skills: ['dedup', 'cleanup'],
    solution: `WITH clean AS (
  SELECT DISTINCT order_id, LOWER(method) AS method, amount, paid_at FROM payments WHERE status = 'success'
)
SELECT method, SUM(amount) FROM clean WHERE paid_at >= '2026-01-01' GROUP BY method`,
    traps: [{
      sql: "SELECT LOWER(method) AS m, SUM(amount) FROM payments WHERE status = 'success' AND paid_at >= '2026-01-01' GROUP BY m",
      hint: 'Your totals are too high: the double-logged payments are counted twice.',
    }],
    hints: ['Remove duplicates before adding up.', 'A duplicate has the same order_id, method, amount and date; only payment_id differs.', 'WITH clean AS (SELECT DISTINCT order_id, LOWER(method) AS method, amount, paid_at FROM payments WHERE ...) SELECT method, SUM(amount) ...'],
    explanation: 'DISTINCT on everything except the ID removes double logs before totalling.',
  },
  {
    id: 'L4-03', level: 4, from: 'marketing', title: 'One row per person',
    body: 'Some people have two accounts. Make a mailing list with one row per email address (ignore capital letters), keeping the oldest account (lowest customer_id). Skip accounts without email. customer_id and email in lower case.',
    skills: ['dedup'],
    solution: 'SELECT MIN(customer_id), LOWER(email) FROM customers WHERE email IS NOT NULL GROUP BY LOWER(email)',
    traps: [{ sql: 'SELECT customer_id, LOWER(email) FROM customers WHERE email IS NOT NULL', hint: 'The same email still appears twice.' }],
    hints: ['Group by the lower-cased email.', 'MIN(customer_id) picks the oldest account in each group.', 'SELECT MIN(customer_id), LOWER(email) FROM customers WHERE email IS NOT NULL GROUP BY ...'],
    explanation: 'Grouping on the cleaned key and taking MIN(id) is a simple way to deduplicate.',
  },
  {
    id: 'L4-04', level: 4, from: 'finance', title: 'Find the double charges',
    body: 'I need the list to send to the gateway: order_id and number of successful payment rows, only for orders with more than one.',
    skills: ['dedup'],
    solution: "SELECT order_id, COUNT(*) FROM payments WHERE status = 'success' GROUP BY order_id HAVING COUNT(*) > 1",
    hints: ['An order should have one successful payment.', 'Group by order_id and keep groups bigger than 1.', "... WHERE status = 'success' GROUP BY order_id HAVING COUNT(*) > 1"],
    explanation: 'GROUP BY + HAVING COUNT(*) > 1 is the standard duplicate finder.',
  },
  {
    id: 'L4-05', level: 4, from: 'manager', title: 'Month-over-month growth',
    body: 'Revenue growth by month for 2026 (no cancelled orders). Month, revenue, growth % against the previous month, rounded to 2 decimals. For January leave growth empty (NULL). Month order.',
    skills: ['month-over-month'],
    solution: `WITH monthly AS (
  SELECT substr(o.order_date, 1, 7) AS month, SUM(i.quantity * i.unit_price) AS revenue
  FROM orders o JOIN order_items i ON i.order_id = o.order_id
  WHERE o.status <> 'cancelled' AND o.order_date >= '2026-01-01' GROUP BY month
)
SELECT month, revenue, ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month)) / LAG(revenue) OVER (ORDER BY month), 2)
FROM monthly ORDER BY month`,
    orderedBy: [0],
    hints: ['Monthly revenue, then compare with the row before.', 'Growth % = 100.0 * (this - previous) / previous.', 'ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month)) / LAG(revenue) OVER (ORDER BY month), 2)'],
    explanation: 'LAG gives last month. Writing 100.0 forces decimal division.',
  },
  {
    id: 'L4-06', level: 4, from: 'marketing', title: 'Do new customers come back?',
    body: 'Cohort retention for customers who signed up January to June 2026. Per signup month: month, customers signed up, how many ordered (not cancelled) in the following calendar month, and that as a % (2 decimals).',
    skills: ['cohort'],
    solution: `WITH cohort AS (
  SELECT customer_id, substr(signup_date, 1, 7) AS month,
    substr(date(signup_date, 'start of month', '+1 month'), 1, 7) AS next_month
  FROM customers WHERE signup_date BETWEEN '2026-01-01' AND '2026-06-30'
)
SELECT c.month, COUNT(DISTINCT c.customer_id), COUNT(DISTINCT o.customer_id),
  ROUND(100.0 * COUNT(DISTINCT o.customer_id) / COUNT(DISTINCT c.customer_id), 2)
FROM cohort c LEFT JOIN orders o ON o.customer_id = c.customer_id
  AND o.status <> 'cancelled' AND substr(o.order_date, 1, 7) = c.next_month
GROUP BY c.month`,
    hints: ['A cohort is a group who joined in the same month.', "date(signup_date, 'start of month', '+1 month') gives the next month. LEFT JOIN orders placed in it.", 'COUNT(DISTINCT c.customer_id), COUNT(DISTINCT o.customer_id), then 100.0 * second / first'],
    explanation: 'The LEFT JOIN keeps everyone in the cohort; only those who ordered next month have a match.',
  },
  {
    id: 'L4-07', level: 4, from: 'manager', title: 'Are people sticking around?',
    body: 'Are customers sticking around? Show it by signup year: year, customers, repeat customers, and repeat % (2 decimals).',
    skills: ['cohort'],
    solution: `WITH per_customer AS (
  SELECT c.customer_id, substr(c.signup_date, 1, 4) AS year, COUNT(o.order_id) AS orders
  FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status <> 'cancelled'
  GROUP BY c.customer_id
)
SELECT year, COUNT(*), SUM(orders >= 2), ROUND(100.0 * SUM(orders >= 2) / COUNT(*), 2) FROM per_customer GROUP BY year`,
    alternates: [
      `WITH per_customer AS (
  SELECT c.customer_id, substr(c.signup_date, 1, 4) AS year, COUNT(o.order_id) AS orders
  FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.customer_id
)
SELECT year, COUNT(*), SUM(orders >= 2), ROUND(100.0 * SUM(orders >= 2) / COUNT(*), 2) FROM per_customer GROUP BY year`,
      // same answer with the year as a number
      `SELECT CAST(substr(c.signup_date, 1, 4) AS INTEGER) AS year, COUNT(*), SUM(n >= 2), ROUND(100.0 * SUM(n >= 2) / COUNT(*), 2)
FROM customers c LEFT JOIN (SELECT customer_id, COUNT(*) AS n FROM orders WHERE status <> 'cancelled' GROUP BY customer_id) x
ON x.customer_id = c.customer_id GROUP BY year`,
    ],
    assumption: 'A repeat customer has 2 or more orders, and everyone who signed up counts.',
    hints: ['Assumption to make: "sticking around" = ordered at least twice.', 'First count orders per customer (LEFT JOIN so zero-order people stay), then summarise per year.', 'SUM(orders >= 2) counts the rows where that is true.'],
    explanation: 'Aggregate twice: per customer, then per cohort.',
  },
  {
    id: 'L4-08', level: 4, from: 'marketing', title: '2026 signup funnel',
    body: 'For customers who signed up in 2026, one row with four numbers: signed up, placed any order, have a successful payment, have a delivered order.',
    skills: ['funnel'],
    solution: `SELECT COUNT(DISTINCT c.customer_id), COUNT(DISTINCT o.customer_id),
  COUNT(DISTINCT CASE WHEN p.payment_id IS NOT NULL THEN c.customer_id END),
  COUNT(DISTINCT CASE WHEN o.status = 'delivered' THEN c.customer_id END)
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
LEFT JOIN payments p ON p.order_id = o.order_id AND p.status = 'success'
WHERE c.signup_date >= '2026-01-01'`,
    hints: ['Each funnel step is a count of distinct customers.', 'LEFT JOIN orders and payments so nobody drops out early.', 'COUNT(DISTINCT CASE WHEN ... THEN c.customer_id END) counts only those who reached a step.'],
    explanation: 'A funnel counts the same people at each step, so you can see where they drop off.',
  },
  {
    id: 'L4-09', level: 4, from: 'finance', title: "Fix Rahul's average order value",
    body: 'Rahul’s query says this is our 2026 average order value, and it looks far too low. Find the bug and send the right number (one value, 2 decimals, no cancelled orders).',
    skills: ['debug'],
    colleagueQuery: `SELECT ROUND(AVG(i.quantity * i.unit_price), 2) AS aov
FROM orders o
JOIN order_items i ON i.order_id = o.order_id
WHERE o.status <> 'cancelled' AND o.order_date >= '2026-01-01'`,
    solution: `SELECT ROUND(SUM(i.quantity * i.unit_price) * 1.0 / COUNT(DISTINCT o.order_id), 2)
FROM orders o JOIN order_items i ON i.order_id = o.order_id
WHERE o.status <> 'cancelled' AND o.order_date >= '2026-01-01'`,
    traps: [{
      sql: "SELECT ROUND(AVG(i.quantity * i.unit_price), 2) FROM orders o JOIN order_items i ON i.order_id = o.order_id WHERE o.status <> 'cancelled' AND o.order_date >= '2026-01-01'",
      hint: 'That is still Rahul’s number. What is one row after the join: an order, or an order line?',
    }],
    hints: ['Look at what AVG is averaging over.', 'After the join, each row is one order line, not one order.', 'Total revenue divided by COUNT(DISTINCT o.order_id).'],
    explanation: 'Joins change what a row means. Averaging lines is not averaging orders.',
  },
  {
    id: 'L4-10', level: 4, from: 'marketing', title: 'Missing campaigns in the report',
    body: 'Sneha’s report should list EVERY campaign with its number of November 2026 orders (zero included), but most campaigns have vanished. Fix it. Campaign name and count.',
    skills: ['debug'],
    colleagueQuery: `SELECT m.name, COUNT(o.order_id) AS november_orders
FROM marketing_campaigns m
LEFT JOIN orders o ON o.campaign_id = m.campaign_id
WHERE o.order_date BETWEEN '2026-11-01' AND '2026-11-30'
GROUP BY m.name`,
    solution: `SELECT m.name, COUNT(o.order_id) FROM marketing_campaigns m
LEFT JOIN orders o ON o.campaign_id = m.campaign_id AND o.order_date BETWEEN '2026-11-01' AND '2026-11-30'
GROUP BY m.name`,
    traps: [{
      sql: `SELECT m.name, COUNT(o.order_id) FROM marketing_campaigns m LEFT JOIN orders o ON o.campaign_id = m.campaign_id
WHERE o.order_date BETWEEN '2026-11-01' AND '2026-11-30' GROUP BY m.name`,
      hint: 'Still the same as Sneha’s. What does WHERE do to the rows that had no order?',
    }],
    hints: ['The join type is right; something later undoes it.', 'WHERE removes rows where order_date is NULL, so it behaves like an inner join.', 'Move the date condition into the ON clause.'],
    explanation: 'Conditions on the right-hand table of a LEFT JOIN belong in ON, not WHERE.',
  },
  {
    id: 'L4-11', level: 4, from: 'ops', title: 'Return rate shows zero',
    body: 'Vikram’s return-rate report shows 0 for every category, which cannot be right. Fix it: category name and return rate % (returned lines ÷ all order lines, 2 decimals).',
    skills: ['debug'],
    colleagueQuery: `SELECT c.name, ROUND(COUNT(r.return_id) / COUNT(*) * 100, 2) AS return_rate
FROM order_items i
JOIN products p ON p.product_id = i.product_id
JOIN categories c ON c.category_id = p.category_id
LEFT JOIN returns r ON r.order_item_id = i.order_item_id
GROUP BY c.name`,
    solution: `SELECT c.name, ROUND(100.0 * COUNT(r.return_id) / COUNT(*), 2)
FROM order_items i JOIN products p ON p.product_id = i.product_id JOIN categories c ON c.category_id = p.category_id
LEFT JOIN returns r ON r.order_item_id = i.order_item_id GROUP BY c.name`,
    hints: ['The counts are fine. Look at the maths.', 'A whole number divided by a whole number drops the decimals in SQLite.', 'Multiply by 100.0 before dividing.'],
    explanation: 'Integer division: 3 / 50 is 0. Start with 100.0 to get a decimal result.',
  },
];
