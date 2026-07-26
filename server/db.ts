import initSqlJs, { Database } from 'sql.js';
import { User, Order, Ticket } from '../src/types.js';

let db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs();
  db = new SQL.Database();

  // Create tables according to requirements
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer'
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL,
      date TEXT NOT NULL,
      is_duplicate INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      category TEXT NOT NULL,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      status TEXT NOT NULL,
      rag_context TEXT,
      execution_trace TEXT,
      created_at TEXT NOT NULL
    );
  `);

  // Seed Dummy Data
  seedDatabase(db);
  return db;
}

function seedDatabase(database: Database) {
  // Clear any existing
  database.run(`DELETE FROM tickets;`);
  database.run(`DELETE FROM orders;`);
  database.run(`DELETE FROM users;`);

  // 1. Users (Admin + Customers)
  // Password plain / hashed simulation: admin123 -> $2a$10$AdminHash..., customer123 -> $2a$10$CustHash...
  database.run(`
    INSERT INTO users (id, name, email, password, role) 
    VALUES (?, ?, ?, ?, ?);
  `, ['usr_admin', 'Chef Marco (Manager)', 'admin@restaurant.com', 'admin123', 'admin']);

  database.run(`
    INSERT INTO users (id, name, email, password, role) 
    VALUES (?, ?, ?, ?, ?);
  `, ['usr_john', 'John Doe', 'john@restaurant.com', 'customer123', 'customer']);

  database.run(`
    INSERT INTO users (id, name, email, password, role) 
    VALUES (?, ?, ?, ?, ?);
  `, ['usr_sarah', 'Sarah Connor', 'sarah@restaurant.com', 'customer123', 'customer']);

  // 2. Orders
  // Active in-transit order for John Doe + a duplicate charge test order
  database.run(`
    INSERT INTO orders (id, user_id, item_name, amount, status, date, is_duplicate)
    VALUES (?, ?, ?, ?, ?, ?, ?);
  `, ['ORD-8821', 'usr_john', 'Gourmet Truffle Burger & Garlic Fries', 24.50, 'In Transit', '2026-07-26 12:15', 0]);

  database.run(`
    INSERT INTO orders (id, user_id, item_name, amount, status, date, is_duplicate)
    VALUES (?, ?, ?, ?, ?, ?, ?);
  `, ['ORD-8822', 'usr_john', 'Gourmet Truffle Burger & Garlic Fries (Duplicate)', 24.50, 'Pending', '2026-07-26 12:15', 1]);

  // Orders for Sarah
  database.run(`
    INSERT INTO orders (id, user_id, item_name, amount, status, date, is_duplicate)
    VALUES (?, ?, ?, ?, ?, ?, ?);
  `, ['ORD-8819', 'usr_sarah', 'Wood-Fired Margherita Pizza & San Pellegrino', 19.00, 'Delivered', '2026-07-25 19:30', 0]);

  database.run(`
    INSERT INTO orders (id, user_id, item_name, amount, status, date, is_duplicate)
    VALUES (?, ?, ?, ?, ?, ?, ?);
  `, ['ORD-8830', 'usr_sarah', 'Seafood Pasta Linguine & Chocolate Lava Cake', 33.50, 'Preparing', '2026-07-26 12:40', 0]);

  // Initial Ticket history
  database.run(`
    INSERT INTO tickets (id, user_id, category, question, answer, status, rag_context, execution_trace, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
  `, [
    'TCK-2026-1001',
    'usr_sarah',
    'General Inquiry',
    'Do you have gluten-free pizza crust available?',
    'Yes! We offer gluten-free cauliflower and rice flour pizza crusts for all our wood-fired pizza selections upon request.',
    'Resolved',
    JSON.stringify(['[Doc: Dietary & Allergen Information] (95% match)\nWe offer Gluten-Free pizza crusts and pasta options upon request.']),
    JSON.stringify(['[Router] Classified as General Inquiry (Confidence 0.98)', '[RAG] Retrieved Dietary & Allergen Information', '[General Agent] Synthesized response']),
    '2026-07-25 20:00'
  ]);
}

export async function getUsers(): Promise<User[]> {
  const database = await getDb();
  const res = database.exec(`SELECT id, name, email, role FROM users`);
  if (!res.length) return [];
  return res[0].values.map((row) => ({
    id: row[0] as string,
    name: row[1] as string,
    email: row[2] as string,
    role: row[3] as any,
  }));
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const database = await getDb();
  const stmt = database.prepare(`SELECT id, name, email, password, role FROM users WHERE email = ?`);
  stmt.bind([email.toLowerCase().trim()]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return {
      id: row.id as string,
      name: row.name as string,
      email: row.email as string,
      password: row.password as string,
      role: row.role as any,
    };
  }
  stmt.free();
  return null;
}

export async function createUser(name: string, email: string, passwordHash: string, role: 'admin' | 'customer' = 'customer'): Promise<User> {
  const database = await getDb();
  const existing = await findUserByEmail(email);
  if (existing) {
    throw new Error('An account with this email address already exists.');
  }

  const userId = `usr_${Date.now().toString().slice(-6)}`;
  database.run(`
    INSERT INTO users (id, name, email, password, role)
    VALUES (?, ?, ?, ?, ?);
  `, [userId, name, email.toLowerCase().trim(), passwordHash, role]);

  return {
    id: userId,
    name,
    email: email.toLowerCase().trim(),
    role,
  };
}

export async function getUserOrders(userId: string): Promise<Order[]> {
  const database = await getDb();
  const stmt = database.prepare(`SELECT * FROM orders WHERE user_id = ? ORDER BY date DESC`);
  stmt.bind([userId]);
  const results: Order[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push({
      id: row.id as string,
      user_id: row.user_id as string,
      item_name: row.item_name as string,
      amount: row.amount as number,
      status: row.status as any,
      date: row.date as string,
      is_duplicate: Boolean(row.is_duplicate)
    });
  }
  stmt.free();
  return results;
}

export async function getAllOrders(): Promise<Order[]> {
  const database = await getDb();
  const res = database.exec(`SELECT * FROM orders ORDER BY date DESC`);
  if (!res.length) return [];
  return res[0].values.map((row) => ({
    id: row[0] as string,
    user_id: row[1] as string,
    item_name: row[2] as string,
    amount: row[3] as number,
    status: row[4] as any,
    date: row[5] as string,
    is_duplicate: Boolean(row[6])
  }));
}

export async function findDuplicateOrders(userId: string): Promise<Order[]> {
  const database = await getDb();
  const stmt = database.prepare(`
    SELECT * FROM orders
    WHERE user_id = ? AND (
      is_duplicate = 1 OR
      amount IN (
        SELECT amount FROM orders
        WHERE user_id = ?
        GROUP BY amount HAVING COUNT(*) > 1
      )
    )
    ORDER BY date DESC
  `);
  stmt.bind([userId, userId]);
  const results: Order[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push({
      id: row.id as string,
      user_id: row.user_id as string,
      item_name: row.item_name as string,
      amount: row.amount as number,
      status: row.status as any,
      date: row.date as string,
      is_duplicate: Boolean(row.is_duplicate)
    });
  }
  stmt.free();
  return results;
}

export async function processRefundInDb(orderId: string): Promise<boolean> {
  const database = await getDb();
  database.run(`UPDATE orders SET status = 'Cancelled' WHERE id = ?`, [orderId]);
  return true;
}

export async function createTicket(ticket: Omit<Ticket, 'created_at'>): Promise<Ticket> {
  const database = await getDb();
  const createdAt = new Date().toISOString().replace('T', ' ').substring(0, 16);
  database.run(`
    INSERT INTO tickets (id, user_id, category, question, answer, status, rag_context, execution_trace, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
  `, [
    ticket.id,
    ticket.user_id,
    ticket.category,
    ticket.question,
    ticket.answer,
    ticket.status,
    JSON.stringify(ticket.rag_context),
    JSON.stringify(ticket.execution_trace),
    createdAt
  ]);

  return {
    ...ticket,
    created_at: createdAt
  };
}

export async function updateTicketStatus(ticketId: string, status: 'Resolved' | 'Escalated' | 'Pending'): Promise<boolean> {
  const database = await getDb();
  database.run(`UPDATE tickets SET status = ? WHERE id = ?`, [status, ticketId]);
  return true;
}

export async function getAllTickets(): Promise<Ticket[]> {
  const database = await getDb();
  const res = database.exec(`SELECT * FROM tickets ORDER BY created_at DESC`);
  if (!res.length) return [];
  return res[0].values.map((row) => ({
    id: row[0] as string,
    user_id: row[1] as string,
    category: row[2] as any,
    question: row[3] as string,
    answer: row[4] as string,
    status: row[5] as any,
    rag_context: row[6] ? JSON.parse(row[6] as string) : [],
    execution_trace: row[7] ? JSON.parse(row[7] as string) : [],
    created_at: row[8] as string
  }));
}

export async function simulateDuplicateCharge(userId: string): Promise<Order> {
  const database = await getDb();
  const newOrdId = `ORD-${Math.floor(8000 + Math.random() * 1000)}`;
  const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
  database.run(`
    INSERT INTO orders (id, user_id, item_name, amount, status, date, is_duplicate)
    VALUES (?, ?, ?, ?, ?, ?, ?);
  `, [newOrdId, userId, 'Gourmet Truffle Burger & Garlic Fries (Simulated Duplicate)', 24.50, 'Pending', now, 1]);

  return {
    id: newOrdId,
    user_id: userId,
    item_name: 'Gourmet Truffle Burger & Garlic Fries (Simulated Duplicate)',
    amount: 24.50,
    status: 'Pending',
    date: now,
    is_duplicate: true
  };
}

export async function resetDatabase(): Promise<void> {
  const database = await getDb();
  seedDatabase(database);
}

