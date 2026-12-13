import type { Ticket } from './types';

export const level3: Ticket[] = [
  {
    id: 'L3-01', level: 3, from: 'manager', title: 'Who reports to whom',
    body: 'Building the org chart. For everyone who has a manager: employee name and manager name.',
    skills: ['self-join'],
    solution: 'SELECT e.full_name, m.full_name FROM employees e JOIN employees m ON m.employee_id = e.manager_id',
    hints: ['Managers are employees too.', 'Join the employees table to itself using two different short names.', 'FROM employees e JOIN employees m ON m.employee_id = e.manager_id'],
    explanation: 'A self join reads one table twice: once as the employee, once as the manager.',
  },
  {
    id: 'L3-02', level: 3, from: 'finance', title: 'Paid more than the boss',
    body: 'Sensitive, keep it to yourself: which employees earn more than their manager? Employee name, their salary, manager salary.',
    skills: ['self-join'],
    solution: 'SELECT e.full_name, e.salary, m.salary FROM employees e JOIN employees m ON m.employee_id = e.manager_id WHERE e.salary > m.salary',
    hints: ['Same idea as the org chart.', 'Once both rows are side by side, compare the salaries in WHERE.', 'FROM employees e JOIN employees m ON ... WHERE e.salary > m.salary'],
    explanation: 'After a self join you can compare any column of the two people.',
  },
  {
    id: 'L3-03', level: 3, from: 'marketing', title: 'Above-average priced products',
    body: 'Which products are priced above our average product price? Name and price.',
    skills: ['subquery'],
    solution: 'SELECT name, price FROM products WHERE price > (SELECT AVG(price) FROM products)',
    hints: ['You need the average first.', 'A query in brackets can be used as a value.', 'WHERE price > (SELECT AVG(price) FROM products)'],
    explanation: 'A subquery runs first and its answer is used by the outer query.',
  },
  {
    id: 'L3-04', level: 3, from: 'marketing', title: 'Signed up, never bought',
    body: 'Win-back campaign: customer_id and full_name of customers who have never placed any order.',
    skills: ['subquery'],
    solution: 'SELECT customer_id, full_name FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM orders)',
    alternates: [
      // a student may also drop people who ordered under a duplicate account
      `SELECT customer_id, full_name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM customers d JOIN orders o ON o.customer_id = d.customer_id
WHERE d.customer_id = c.customer_id OR LOWER(d.email) = LOWER(c.email))`,
    ],
    hints: ['Start with all customers, remove those who ordered.', 'NOT IN works with a subquery.', 'WHERE customer_id NOT IN (SELECT ... FROM orders)'],
    explanation: 'NOT IN keeps rows whose value is absent from the subquery’s list.',
  },
  {
    id: 'L3-05', level: 3, from: 'finance', title: 'Average order value per month',
    body: 'Average order value for each month of 2026, cancelled orders excluded. Month (like 2026-01) and AOV rounded to 2 decimals.',
    skills: ['cte'],
    solution: `WITH totals AS (
  SELECT o.order_id, substr(o.order_date, 1, 7) AS month, SUM(i.quantity * i.unit_price) AS total
  FROM orders o JOIN order_items i ON i.order_id = o.order_id
  WHERE o.status <> 'cancelled' AND o.order_date >= '2026-01-01'
  GROUP BY o.order_id
)
SELECT month, ROUND(AVG(total), 2) FROM totals GROUP BY month`,
    traps: [{
      sql: `SELECT substr(o.order_date, 1, 7), ROUND(AVG(i.quantity * i.unit_price), 2) FROM orders o JOIN order_items i ON i.order_id = o.order_id
WHERE o.status <> 'cancelled' AND o.order_date >= '2026-01-01' GROUP BY 1`,
      hint: 'You averaged order LINES, not orders. Total each order first.',
    }],
    hints: ['Two steps: total per order, then average per month.', 'A CTE (WITH name AS (...)) holds the first step.', 'WITH totals AS (SELECT order_id, month, SUM(...) ...) SELECT month, ROUND(AVG(total), 2) FROM totals GROUP BY month'],
    explanation: 'A CTE names a mid-step so the final query stays readable.',
  },
  {
    id: 'L3-06', level: 3, from: 'ops', title: "Each customer's latest order",
    body: 'For customers with customer_id up to 100: their most recent order. customer_id, order_id, order_date. If two orders share a date, the higher order_id is the latest.',
    skills: ['row-number', 'cte'],
    solution: `WITH ranked AS (
  SELECT customer_id, order_id, order_date,
    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC, order_id DESC) AS rn
  FROM orders WHERE customer_id <= 100
)
SELECT customer_id, order_id, order_date FROM ranked WHERE rn = 1`,
    hints: ['Number each customer’s orders, newest first.', 'ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ...) restarts for every customer.', 'WITH ranked AS (SELECT ..., ROW_NUMBER() OVER (...) AS rn FROM orders) SELECT ... WHERE rn = 1'],
    explanation: '"Latest per group" is the classic ROW_NUMBER pattern.',
  },
  {
    id: 'L3-07', level: 3, from: 'marketing', title: 'Top 3 sellers in each category',
    body: 'For the homepage: top 3 products by revenue in every category (no cancelled orders). Category name, product name, revenue, rank. Sorted by category then rank.',
    skills: ['rank', 'cte'],
    solution: `WITH sales AS (
  SELECT c.name AS category, p.name AS product, SUM(i.quantity * i.unit_price) AS revenue
  FROM order_items i JOIN orders o ON o.order_id = i.order_id
  JOIN products p ON p.product_id = i.product_id JOIN categories c ON c.category_id = p.category_id
  WHERE o.status <> 'cancelled' GROUP BY c.name, p.name
), ranked AS (
  SELECT *, RANK() OVER (PARTITION BY category ORDER BY revenue DESC) AS rnk FROM sales
)
SELECT category, product, revenue, rnk FROM ranked WHERE rnk <= 3 ORDER BY category, rnk`,
    orderedBy: [0, 3],
    hints: ['First revenue per product, then rank inside each category.', 'RANK() OVER (PARTITION BY category ORDER BY revenue DESC)', 'Two CTEs: sales, then ranked. Finish with WHERE rnk <= 3.'],
    explanation: 'PARTITION BY restarts the ranking for each category. You filter on it in an outer step.',
  },
  {
    id: 'L3-08', level: 3, from: 'finance', title: 'Cumulative revenue 2026',
    body: 'Board deck: for each month of 2026, revenue (no cancelled orders) and the running total so far. Month, revenue, running total, in month order.',
    skills: ['running-total', 'cte'],
    solution: `WITH monthly AS (
  SELECT substr(o.order_date, 1, 7) AS month, SUM(i.quantity * i.unit_price) AS revenue
  FROM orders o JOIN order_items i ON i.order_id = o.order_id
  WHERE o.status <> 'cancelled' AND o.order_date >= '2026-01-01' GROUP BY month
)
SELECT month, revenue, SUM(revenue) OVER (ORDER BY month) FROM monthly ORDER BY month`,
    orderedBy: [0],
    hints: ['Monthly revenue first.', 'SUM(revenue) OVER (ORDER BY month) keeps adding.', 'WITH monthly AS (...) SELECT month, revenue, SUM(revenue) OVER (ORDER BY month) FROM monthly'],
    explanation: 'A window SUM with ORDER BY adds up everything from the first row to the current one.',
  },
  {
    id: 'L3-09', level: 3, from: 'manager', title: 'Order count change',
    body: 'For each month of 2026: number of orders (all statuses), previous month’s number, and the difference (this minus previous). For January, leave previous and difference empty (NULL). Month order.',
    skills: ['lag', 'cte'],
    solution: `WITH monthly AS (
  SELECT substr(order_date, 1, 7) AS month, COUNT(*) AS orders FROM orders WHERE order_date >= '2026-01-01' GROUP BY month
)
SELECT month, orders, LAG(orders) OVER (ORDER BY month), orders - LAG(orders) OVER (ORDER BY month)
FROM monthly ORDER BY month`,
    orderedBy: [0],
    hints: ['Count per month, then look one row back.', 'LAG(orders) OVER (ORDER BY month) gives the previous row’s value.', 'SELECT month, orders, LAG(orders) OVER (...), orders - LAG(orders) OVER (...)'],
    explanation: 'LAG reads the row before without a self join.',
  },
  {
    id: 'L3-10', level: 3, from: 'finance', title: 'Top earner per department',
    body: 'Compensation review: who is the top earner in each department? Department name, employee name, salary.',
    skills: ['rank', 'subquery'],
    solution: `SELECT department, full_name, salary FROM (
  SELECT d.name AS department, e.full_name, e.salary, RANK() OVER (PARTITION BY d.name ORDER BY e.salary DESC) AS rnk
  FROM employees e JOIN departments d ON d.department_id = e.department_id
) WHERE rnk = 1`,
    alternates: [
      `SELECT department, full_name, salary FROM (
SELECT d.name AS department, e.full_name, e.salary, RANK() OVER (PARTITION BY d.name ORDER BY e.salary DESC) AS rnk
FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id) WHERE rnk = 1`,
    ],
    assumption: 'If two people tie for the top salary, list both. An empty department may be left out or shown blank.',
    hints: ['Rank salaries inside each department.', 'RANK keeps ties; filter rnk = 1 outside.', 'SELECT ... FROM (SELECT ..., RANK() OVER (PARTITION BY ... ORDER BY salary DESC) AS rnk ...) WHERE rnk = 1'],
    explanation: 'RANK gives tied people the same number, so nobody is dropped by accident.',
  },
  {
    id: 'L3-11', level: 3, from: 'marketing', title: 'Our big spenders',
    body: 'Give me our big spenders: customer_id and total spend (no cancelled orders).',
    skills: ['cte', 'subquery'],
    solution: `WITH spend AS (
  SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total
  FROM orders o JOIN order_items i ON i.order_id = o.order_id
  WHERE o.status <> 'cancelled' GROUP BY o.customer_id
)
SELECT customer_id, total FROM spend WHERE total > (SELECT AVG(total) FROM spend)`,
    alternates: [
      `SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i ON i.order_id = o.order_id
WHERE o.status <> 'cancelled' GROUP BY o.customer_id ORDER BY total DESC LIMIT 10`,
    ],
    assumption: '"Big spender" means spending more than the average buying customer (a top 10 is also accepted).',
    hints: ['Assumption to make: above the average customer’s total spend.', 'Build total spend per customer in a CTE, then compare to the average of that CTE.', 'WITH spend AS (...) SELECT customer_id, total FROM spend WHERE total > (SELECT AVG(total) FROM spend)'],
    explanation: 'A CTE can be reused: once for the rows and once inside a subquery for the average.',
  },
];
