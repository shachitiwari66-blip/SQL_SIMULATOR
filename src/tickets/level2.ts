import type { Ticket } from './types';

export const level2: Ticket[] = [
  {
    id: 'L2-01', level: 2, from: 'finance', title: "Last quarter's refunds by payment method",
    body: "Need last quarter's refund total by payment method before 5pm. Two columns: method (in lower case) and total refunded. \"Last quarter\" = returns dated July to September 2026.",
    skills: ['inner-join', 'group-by', 'aggregates', 'date-functions'],
    solution: `SELECT LOWER(p.method) AS method, SUM(r.refund_amount) AS refunded
FROM returns r
JOIN order_items i ON i.order_item_id = r.order_item_id
JOIN payments p ON p.order_id = i.order_id AND p.status = 'success'
WHERE r.return_date BETWEEN '2026-07-01' AND '2026-09-30'
GROUP BY LOWER(p.method)`,
    traps: [{
      sql: `SELECT p.method, SUM(r.refund_amount) FROM returns r JOIN order_items i ON i.order_item_id = r.order_item_id
JOIN payments p ON p.order_id = i.order_id AND p.status = 'success'
WHERE r.return_date BETWEEN '2026-07-01' AND '2026-09-30' GROUP BY p.method`,
      hint: '"UPI" and "upi" are showing as separate methods. Group on LOWER(method).',
    }],
    hints: ['Path: returns → order_items → payments.', 'Join on order_item_id, then on order_id. Group by the lower-cased method and SUM the refunds.', 'SELECT LOWER(p.method), SUM(r.refund_amount) FROM returns r JOIN order_items i ... JOIN payments p ... WHERE r.return_date BETWEEN ... GROUP BY ...'],
    explanation: 'Two joins connect each refund to the way the order was paid. GROUP BY gives one row per method.',
  },
  {
    id: 'L2-02', level: 2, from: 'ops', title: 'Order status overview',
    body: 'For the weekly ops review: how many orders are in each status, all time? status and count.',
    skills: ['group-by', 'aggregates'],
    solution: 'SELECT status, COUNT(*) FROM orders GROUP BY status',
    hints: ['One row per status.', 'GROUP BY status, then count rows.', 'SELECT status, COUNT(*) FROM orders GROUP BY ...'],
    explanation: 'GROUP BY collapses rows with the same value; COUNT(*) counts the rows in each group.',
  },
  {
    id: 'L2-03', level: 2, from: 'manager', title: '2026 revenue by category',
    body: 'Leadership wants 2026 revenue by product category. Revenue = quantity × unit_price, leaving out cancelled orders. Category name and revenue, highest first.',
    skills: ['inner-join', 'group-by', 'aggregates'],
    solution: `SELECT c.name, SUM(i.quantity * i.unit_price) AS revenue
FROM order_items i
JOIN orders o ON o.order_id = i.order_id
JOIN products p ON p.product_id = i.product_id
JOIN categories c ON c.category_id = p.category_id
WHERE o.status <> 'cancelled' AND o.order_date BETWEEN '2026-01-01' AND '2026-12-31'
GROUP BY c.name ORDER BY revenue DESC`,
    orderedBy: [1],
    traps: [{
      sql: `SELECT c.name, SUM(i.quantity * i.unit_price) AS revenue FROM order_items i JOIN orders o ON o.order_id = i.order_id
JOIN products p ON p.product_id = i.product_id JOIN categories c ON c.category_id = p.category_id
WHERE o.order_date >= '2026-01-01' GROUP BY c.name ORDER BY revenue DESC`,
      hint: 'Cancelled orders are still counted in your revenue.',
    }],
    hints: ['You need four tables: order_items, orders, products, categories.', "Filter status <> 'cancelled' and the 2026 dates, then SUM per category name.", 'FROM order_items i JOIN orders o ... JOIN products p ... JOIN categories c ... GROUP BY c.name ORDER BY revenue DESC'],
    explanation: 'Each join adds the next piece of information. The total is summed per category.',
  },
  {
    id: 'L2-04', level: 2, from: 'marketing', title: 'Loyalty programme shortlist',
    body: 'Who has placed more than 8 orders (not counting cancelled ones)? customer_id, full_name and number of orders.',
    skills: ['having', 'group-by', 'inner-join'],
    solution: `SELECT c.customer_id, c.full_name, COUNT(*) AS orders
FROM customers c JOIN orders o ON o.customer_id = c.customer_id
WHERE o.status <> 'cancelled'
GROUP BY c.customer_id, c.full_name HAVING COUNT(*) > 8`,
    traps: [{
      sql: `SELECT c.customer_id, c.full_name, COUNT(*) FROM customers c JOIN orders o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.full_name HAVING COUNT(*) > 8`,
      hint: 'You counted cancelled orders too.',
    }],
    hints: ['Count orders per customer, then keep the big counts.', 'WHERE filters rows before grouping; HAVING filters groups after.', "... WHERE o.status <> 'cancelled' GROUP BY c.customer_id HAVING COUNT(*) > 8"],
    explanation: 'HAVING is the filter for totals.',
  },
  {
    id: 'L2-05', level: 2, from: 'ops', title: 'Dead stock',
    body: 'Warehouse space is tight. Which products have never appeared in any order? product_id and name.',
    skills: ['left-join'],
    solution: 'SELECT p.product_id, p.name FROM products p LEFT JOIN order_items i ON i.product_id = p.product_id WHERE i.order_item_id IS NULL',
    hints: ['You are looking for something that is missing.', 'LEFT JOIN keeps every product, even with no matching order line.', 'FROM products p LEFT JOIN order_items i ON ... WHERE i.order_item_id IS NULL'],
    explanation: 'A LEFT JOIN fills NULL where there is no match, so "IS NULL" finds the never-sold ones.',
  },
  {
    id: 'L2-06', level: 2, from: 'manager', title: 'Headcount by department',
    body: 'HR asked for headcount per department. Include every department, even empty ones. Department name and number of employees.',
    skills: ['left-join', 'aggregates', 'group-by'],
    solution: 'SELECT d.name, COUNT(e.employee_id) FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.name',
    traps: [
      { sql: 'SELECT d.name, COUNT(*) FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id GROUP BY d.name', hint: 'An empty department shows 1. COUNT(*) counts the blank row; count a column from employees instead.' },
      { sql: 'SELECT d.name, COUNT(*) FROM departments d JOIN employees e ON e.department_id = d.department_id GROUP BY d.name', hint: 'A department with nobody in it is missing. Which join keeps it?' },
    ],
    hints: ['Start from departments so none is lost.', 'LEFT JOIN employees, then count employee_id.', 'SELECT d.name, COUNT(e.employee_id) FROM departments d LEFT JOIN employees e ON ... GROUP BY d.name'],
    explanation: 'COUNT(column) skips NULLs, so an empty department correctly shows 0.',
  },
  {
    id: 'L2-07', level: 2, from: 'finance', title: 'Order size buckets',
    body: 'For November 2026 orders that were not cancelled: order_id, order total, and a size label. "Large" for 10,000 or more, "Medium" for 3,000 or more, otherwise "Small".',
    skills: ['case', 'group-by', 'aggregates'],
    solution: `SELECT o.order_id, SUM(i.quantity * i.unit_price) AS total,
  CASE WHEN SUM(i.quantity * i.unit_price) >= 10000 THEN 'Large'
       WHEN SUM(i.quantity * i.unit_price) >= 3000 THEN 'Medium' ELSE 'Small' END AS size
FROM orders o JOIN order_items i ON i.order_id = o.order_id
WHERE o.status <> 'cancelled' AND o.order_date BETWEEN '2026-11-01' AND '2026-11-30'
GROUP BY o.order_id`,
    hints: ['First total each order, then label it.', 'CASE WHEN ... THEN ... ELSE ... END works on SUM(...) too.', "CASE WHEN SUM(quantity * unit_price) >= 10000 THEN 'Large' WHEN ... ELSE 'Small' END"],
    explanation: 'CASE is SQL’s if/else. The first matching WHEN wins, so test the biggest threshold first.',
  },
  {
    id: 'L2-08', level: 2, from: 'manager', title: 'How is 2026 going?',
    body: 'How has 2026 been going, month by month? Keep it simple: month (like 2026-03) and one number, in month order.',
    skills: ['date-functions', 'group-by', 'aggregates'],
    solution: `SELECT strftime('%Y-%m', o.order_date) AS month, SUM(i.quantity * i.unit_price)
FROM orders o JOIN order_items i ON i.order_id = o.order_id
WHERE o.status <> 'cancelled' AND o.order_date >= '2026-01-01'
GROUP BY month ORDER BY month`,
    alternates: [
      "SELECT strftime('%Y-%m', order_date) AS month, COUNT(*) FROM orders WHERE status <> 'cancelled' AND order_date >= '2026-01-01' GROUP BY month ORDER BY month",
      "SELECT strftime('%Y-%m', order_date) AS month, COUNT(*) FROM orders WHERE order_date >= '2026-01-01' GROUP BY month ORDER BY month",
    ],
    orderedBy: [0],
    assumption: '"How are we going" means revenue excluding cancelled orders (order count is also accepted).',
    hints: ['Assumption to make: the number is revenue, without cancelled orders.', "strftime('%Y-%m', order_date) turns a date into its month.", "SELECT strftime('%Y-%m', o.order_date) AS month, SUM(...) ... GROUP BY month ORDER BY month"],
    explanation: 'Grouping by the month part of a date is how most trend reports are built.',
  },
  {
    id: 'L2-09', level: 2, from: 'marketing', title: 'Price band mix',
    body: 'How many products fall in each price band? "Budget" under 1,000, "Mid" under 5,000, otherwise "Premium". Band and count.',
    skills: ['case', 'group-by'],
    solution: "SELECT CASE WHEN price < 1000 THEN 'Budget' WHEN price < 5000 THEN 'Mid' ELSE 'Premium' END AS band, COUNT(*) FROM products GROUP BY band",
    hints: ['Make the band first, then count per band.', 'You can GROUP BY the name you gave the CASE.', "SELECT CASE WHEN price < 1000 THEN 'Budget' ... END AS band, COUNT(*) FROM products GROUP BY band"],
    explanation: 'CASE creates a new category, and GROUP BY can use it like a real column.',
  },
  {
    id: 'L2-10', level: 2, from: 'marketing', title: 'Which campaigns worked?',
    body: 'Which of our campaigns actually worked? I need campaign name and one number I can compare.',
    skills: ['inner-join', 'group-by', 'aggregates'],
    solution: `SELECT m.name, COUNT(*) FROM marketing_campaigns m
JOIN orders o ON o.campaign_id = m.campaign_id WHERE o.status <> 'cancelled' GROUP BY m.name`,
    alternates: [
      `SELECT m.name, SUM(i.quantity * i.unit_price) FROM marketing_campaigns m JOIN orders o ON o.campaign_id = m.campaign_id
JOIN order_items i ON i.order_id = o.order_id WHERE o.status <> 'cancelled' GROUP BY m.name`,
      'SELECT m.name, COUNT(*) FROM marketing_campaigns m JOIN orders o ON o.campaign_id = m.campaign_id GROUP BY m.name',
    ],
    assumption: '"Worked" means orders (or revenue) the campaign brought in, without cancelled orders.',
    hints: ['Assumption to make: measure orders or revenue, not counting cancelled.', 'orders.campaign_id links an order to its campaign.', 'FROM marketing_campaigns m JOIN orders o ON ... GROUP BY m.name'],
    explanation: 'Turning a vague word like "worked" into a measurable number is half the job.',
  },
  {
    id: 'L2-11', level: 2, from: 'ops', title: 'Return turnaround',
    body: 'How many days after ordering do items come back? Average days per return reason, rounded to 2 decimals. Show "Not given" where reason is blank. Reason and average days.',
    skills: ['date-functions', 'inner-join', 'aggregates'],
    solution: `SELECT COALESCE(r.reason, 'Not given') AS reason, ROUND(AVG(julianday(r.return_date) - julianday(o.order_date)), 2)
FROM returns r JOIN order_items i ON i.order_item_id = r.order_item_id
JOIN orders o ON o.order_id = i.order_id GROUP BY r.reason`,
    hints: ['julianday() turns a date into a number, so you can subtract.', 'Join returns → order_items → orders. COALESCE replaces NULL.', "SELECT COALESCE(r.reason, 'Not given'), ROUND(AVG(julianday(r.return_date) - julianday(o.order_date)), 2) ..."],
    explanation: 'julianday(end) - julianday(start) gives the days between two dates. COALESCE picks the first non-NULL value.',
  },
];
