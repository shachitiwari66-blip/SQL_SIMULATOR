export const SIM_TODAY = '2026-12-15';

export const DDL = `
CREATE TABLE departments (department_id INTEGER PRIMARY KEY, name TEXT, location TEXT);
CREATE TABLE employees (employee_id INTEGER PRIMARY KEY, full_name TEXT, department_id INTEGER REFERENCES departments, manager_id INTEGER REFERENCES employees, title TEXT, salary INTEGER, hire_date TEXT);
CREATE TABLE categories (category_id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE products (product_id INTEGER PRIMARY KEY, name TEXT, category_id INTEGER REFERENCES categories, price INTEGER, cost INTEGER, launch_date TEXT, is_active INTEGER);
CREATE TABLE customers (customer_id INTEGER PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT, city TEXT, signup_date TEXT);
CREATE TABLE marketing_campaigns (campaign_id INTEGER PRIMARY KEY, name TEXT, channel TEXT, start_date TEXT, end_date TEXT, budget INTEGER);
CREATE TABLE orders (order_id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers, order_date TEXT, status TEXT, campaign_id INTEGER REFERENCES marketing_campaigns);
CREATE TABLE order_items (order_item_id INTEGER PRIMARY KEY, order_id INTEGER REFERENCES orders, product_id INTEGER REFERENCES products, quantity INTEGER, unit_price INTEGER);
CREATE TABLE payments (payment_id INTEGER PRIMARY KEY, order_id INTEGER REFERENCES orders, method TEXT, amount INTEGER, status TEXT, paid_at TEXT);
CREATE TABLE returns (return_id INTEGER PRIMARY KEY, order_item_id INTEGER REFERENCES order_items, return_date TEXT, reason TEXT, refund_amount INTEGER);
`;

export const TABLE_LINKS: { from: string; to: string }[] = [
  { from: 'employees.department_id', to: 'departments.department_id' },
  { from: 'employees.manager_id', to: 'employees.employee_id' },
  { from: 'products.category_id', to: 'categories.category_id' },
  { from: 'orders.customer_id', to: 'customers.customer_id' },
  { from: 'orders.campaign_id', to: 'marketing_campaigns.campaign_id' },
  { from: 'order_items.order_id', to: 'orders.order_id' },
  { from: 'order_items.product_id', to: 'products.product_id' },
  { from: 'payments.order_id', to: 'orders.order_id' },
  { from: 'returns.order_item_id', to: 'order_items.order_item_id' },
];
