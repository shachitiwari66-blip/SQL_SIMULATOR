export type Person = 'manager' | 'marketing' | 'finance' | 'ops';

export type Ticket = {
  id: string; // L<level>-<nn>, never reused: saved progress refers to it
  level: 1 | 2 | 3 | 4;
  from: Person;
  title: string;
  body: string;
  skills: string[];
  solution: string;
  alternates?: string[];
  orderedBy?: number[]; // indexes of the sort-key columns, only when the ticket asks for an order
  assumption?: string;
  colleagueQuery?: string;
  traps?: { sql: string; hint: string }[];
  hints: [string, string, string];
  explanation: string;
};

export const PEOPLE: Record<Person, { name: string; role: string }> = {
  manager: { name: 'Priya Sharma', role: 'Data Team Manager' },
  marketing: { name: 'Arjun Mehta', role: 'Marketing Lead' },
  finance: { name: 'Neha Iyer', role: 'Finance' },
  ops: { name: 'Karan Singh', role: 'Operations' },
};
