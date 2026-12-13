// A second answer for every ticket, written a different way. It must match the ticket's solution.
const LIVE = "status <> 'cancelled'";
const LINE_2026 = `SELECT i.order_id, i.product_id, i.quantity * i.unit_price AS amt, substr(o.order_date, 1, 7) AS m
  FROM order_items i JOIN orders o USING (order_id) WHERE o.${LIVE} AND substr(o.order_date, 1, 4) = '2026'`;
const MONTHS_2026 = `SELECT m, SUM(amt) AS rev FROM (${LINE_2026}) GROUP BY m`;

export const CHECKS: Record<string, string> = {
  'L1-01': 'SELECT name, price FROM products WHERE is_active <> 0',
  'L1-02': 'SELECT name, price FROM products WHERE price >= 5001 ORDER BY -price, name',
  'L1-03': 'SELECT channel FROM marketing_campaigns GROUP BY channel',
  'L1-04': "SELECT order_id, customer_id, order_date FROM orders WHERE status LIKE 'cancelled' AND strftime('%Y-%m', order_date) = '2026-11'",
  'L1-05': 'SELECT customer_id, full_name FROM customers EXCEPT SELECT customer_id, full_name FROM customers WHERE email IS NOT NULL',
  'L1-06': "SELECT order_id, order_date, status FROM orders WHERE status = 'processing' OR status = 'shipped'",
  'L1-07': "SELECT customer_id, full_name FROM customers WHERE city LIKE 'mumbai'",
  'L1-08': "SELECT name, price FROM products WHERE instr(lower(name), 'wireless') > 0",
  'L1-09': "SELECT payment_id, order_id, amount FROM (SELECT *, ROW_NUMBER() OVER (ORDER BY amount DESC, payment_id) AS n FROM payments WHERE status = 'success') WHERE n <= 25 ORDER BY n",
  'L1-10': 'SELECT customer_id, full_name, signup_date FROM (SELECT *, ROW_NUMBER() OVER (ORDER BY signup_date DESC, customer_id DESC) AS n FROM customers) WHERE n <= 5 ORDER BY n',
  'L1-11': "SELECT p.name, p.price FROM products p JOIN categories c USING (category_id) WHERE c.name = 'Electronics' ORDER BY p.price DESC, p.name LIMIT 5",

  'L2-01': `SELECT method, SUM(refund_amount) FROM (
    SELECT r.refund_amount, (SELECT LOWER(MIN(method)) FROM payments p WHERE p.order_id = i.order_id AND p.status = 'success') AS method
    FROM returns r JOIN order_items i USING (order_item_id) WHERE strftime('%Y-%m', r.return_date) IN ('2026-07', '2026-08', '2026-09')
  ) GROUP BY method`,
  'L2-02': 'SELECT DISTINCT status, COUNT(*) OVER (PARTITION BY status) FROM orders',
  'L2-03': `SELECT c.name, SUM(l.amt) AS rev FROM (${LINE_2026}) l JOIN products p USING (product_id) JOIN categories c USING (category_id) GROUP BY c.category_id ORDER BY rev DESC`,
  'L2-04': `SELECT customer_id, full_name, n FROM (SELECT c.customer_id, c.full_name,
    (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.customer_id AND o.${LIVE}) AS n FROM customers c) WHERE n >= 9`,
  'L2-05': 'SELECT product_id, name FROM products p WHERE NOT EXISTS (SELECT 1 FROM order_items i WHERE i.product_id = p.product_id)',
  'L2-06': 'SELECT name, (SELECT COUNT(*) FROM employees e WHERE e.department_id = d.department_id) FROM departments d',
  'L2-07': `SELECT order_id, total, CASE WHEN total < 3000 THEN 'Small' WHEN total < 10000 THEN 'Medium' ELSE 'Large' END
    FROM (SELECT o.order_id, (SELECT SUM(quantity * unit_price) FROM order_items i WHERE i.order_id = o.order_id) AS total
    FROM orders o WHERE o.${LIVE} AND substr(o.order_date, 1, 7) = '2026-11')`,
  'L2-08': `${MONTHS_2026} ORDER BY m`,
  'L2-09': `SELECT 'Budget', COUNT(*) FROM products WHERE price < 1000
    UNION ALL SELECT 'Mid', COUNT(*) FROM products WHERE price >= 1000 AND price < 5000
    UNION ALL SELECT 'Premium', COUNT(*) FROM products WHERE price >= 5000`,
  'L2-10': `SELECT name, (SELECT COUNT(*) FROM orders o WHERE o.campaign_id = m.campaign_id AND o.${LIVE}) FROM marketing_campaigns m`,
  'L2-11': `SELECT reason, ROUND(SUM(days) * 1.0 / COUNT(*), 2) FROM (
    SELECT IFNULL(r.reason, 'Not given') AS reason, CAST(julianday(r.return_date) - julianday(o.order_date) AS INTEGER) AS days
    FROM returns r, order_items i, orders o WHERE i.order_item_id = r.order_item_id AND o.order_id = i.order_id) GROUP BY reason`,

  'L3-01': 'SELECT full_name, (SELECT full_name FROM employees m WHERE m.employee_id = e.manager_id) FROM employees e WHERE manager_id IS NOT NULL',
  'L3-02': `SELECT full_name, salary, boss FROM (SELECT full_name, salary,
    (SELECT salary FROM employees m WHERE m.employee_id = e.manager_id) AS boss FROM employees e) WHERE salary > boss`,
  'L3-03': 'WITH a AS (SELECT SUM(price) * 1.0 / COUNT(*) AS avg FROM products) SELECT name, price FROM products, a WHERE price > a.avg',
  'L3-04': 'SELECT c.customer_id, c.full_name FROM customers c LEFT JOIN orders o USING (customer_id) WHERE o.order_id IS NULL',
  'L3-05': `SELECT m, ROUND(SUM(amt) * 1.0 / COUNT(DISTINCT order_id), 2) FROM (${LINE_2026}) GROUP BY m`,
  'L3-06': `SELECT customer_id, order_id, order_date FROM orders o WHERE customer_id <= 100 AND NOT EXISTS (
    SELECT 1 FROM orders n WHERE n.customer_id = o.customer_id AND (n.order_date, n.order_id) > (o.order_date, o.order_id))`,
  'L3-07': `WITH sales AS (SELECT c.name AS cat, p.name AS prod, SUM(i.quantity * i.unit_price) AS rev
    FROM categories c JOIN products p USING (category_id) JOIN order_items i USING (product_id) JOIN orders o USING (order_id)
    WHERE o.${LIVE} GROUP BY p.product_id)
    SELECT cat, prod, rev, n FROM (SELECT s.*, 1 + (SELECT COUNT(*) FROM sales t WHERE t.cat = s.cat AND t.rev > s.rev) AS n FROM sales s)
    WHERE n < 4 ORDER BY cat, n`,
  'L3-08': `WITH m AS (${MONTHS_2026}) SELECT m, rev, (SELECT SUM(rev) FROM m b WHERE b.m <= a.m) FROM m a ORDER BY m`,
  'L3-09': `WITH x AS (SELECT strftime('%Y-%m', order_date) AS m, COUNT(order_id) AS n FROM orders WHERE order_date LIKE '2026%' GROUP BY m)
    SELECT a.m, a.n, b.n, a.n - b.n FROM x a LEFT JOIN x b ON b.m = strftime('%Y-%m', a.m || '-01', '-1 month') ORDER BY a.m`,
  'L3-10': `SELECT d.name, e.full_name, e.salary FROM employees e JOIN departments d USING (department_id)
    WHERE e.salary = (SELECT MAX(salary) FROM employees x WHERE x.department_id = e.department_id)`,
  'L3-11': `SELECT customer_id, total FROM (SELECT customer_id, total, AVG(total) OVER () AS mean FROM (
    SELECT o.customer_id, SUM(i.quantity * i.unit_price) AS total FROM orders o JOIN order_items i USING (order_id)
    WHERE o.${LIVE} GROUP BY o.customer_id)) WHERE total > mean`,

  'L4-01': `SELECT CASE LOWER(city) WHEN 'mumbai' THEN 'Mumbai' WHEN 'delhi' THEN 'Delhi' WHEN 'bengaluru' THEN 'Bengaluru'
    WHEN 'pune' THEN 'Pune' WHEN 'chennai' THEN 'Chennai' WHEN 'hyderabad' THEN 'Hyderabad' WHEN 'kolkata' THEN 'Kolkata'
    WHEN 'jaipur' THEN 'Jaipur' END AS c, COUNT(*) FROM customers GROUP BY c`,
  'L4-02': `SELECT m, SUM(amount) FROM (SELECT LOWER(method) AS m, amount FROM payments
    WHERE payment_id IN (SELECT MIN(payment_id) FROM payments WHERE status = 'success' GROUP BY order_id)
    AND substr(paid_at, 1, 4) = '2026') GROUP BY m`,
  'L4-03': `SELECT customer_id, LOWER(email) FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY LOWER(email) ORDER BY customer_id) AS n
    FROM customers WHERE email IS NOT NULL) WHERE n = 1`,
  'L4-04': `SELECT DISTINCT order_id, n FROM (SELECT order_id, COUNT(*) OVER (PARTITION BY order_id) AS n FROM payments WHERE status = 'success') WHERE n > 1`,
  'L4-05': `WITH m AS (${MONTHS_2026}) SELECT a.m, a.rev, ROUND((a.rev * 100.0 / b.rev) - 100, 2) FROM m a
    LEFT JOIN m b ON b.m = strftime('%Y-%m', a.m || '-01', '-1 month') ORDER BY a.m`,
  'L4-06': `SELECT m, COUNT(*), SUM(back), ROUND(AVG(back) * 100.0, 2) FROM (
    SELECT substr(c.signup_date, 1, 7) AS m, EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.${LIVE}
      AND strftime('%Y-%m', o.order_date) = strftime('%Y-%m', c.signup_date, 'start of month', '+1 month')) AS back
    FROM customers c WHERE c.signup_date >= '2026-01-01' AND c.signup_date < '2026-07-01') GROUP BY m`,
  'L4-07': `SELECT y, COUNT(*), SUM(r), ROUND(AVG(r) * 100.0, 2) FROM (
    SELECT strftime('%Y', signup_date) AS y,
    (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.customer_id AND o.${LIVE}) > 1 AS r FROM customers c) GROUP BY y`,
  'L4-08': `WITH s AS (SELECT customer_id FROM customers WHERE substr(signup_date, 1, 4) = '2026') SELECT
    (SELECT COUNT(*) FROM s),
    (SELECT COUNT(*) FROM s WHERE customer_id IN (SELECT customer_id FROM orders)),
    (SELECT COUNT(*) FROM s WHERE customer_id IN (SELECT o.customer_id FROM orders o JOIN payments p USING (order_id) WHERE p.status = 'success')),
    (SELECT COUNT(*) FROM s WHERE customer_id IN (SELECT customer_id FROM orders WHERE status = 'delivered'))`,
  'L4-09': `SELECT ROUND(AVG(total), 2) FROM (SELECT SUM(amt) AS total FROM (${LINE_2026}) GROUP BY order_id)`,
  'L4-10': `SELECT name, (SELECT COUNT(*) FROM orders o WHERE o.campaign_id = m.campaign_id AND substr(o.order_date, 1, 7) = '2026-11') FROM marketing_campaigns m`,
  'L4-11': `SELECT c.name, ROUND(AVG(CASE WHEN i.order_item_id IN (SELECT order_item_id FROM returns) THEN 100.0 ELSE 0 END), 2)
    FROM categories c JOIN products p USING (category_id) JOIN order_items i USING (product_id) GROUP BY c.category_id`,
};
