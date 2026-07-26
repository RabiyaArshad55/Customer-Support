# database.py - SQLite setup and dummy data
import sqlite3

DB_NAME = "support_system.db"

def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Create tables
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT NOT NULL
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            amount REAL NOT NULL,
            status TEXT NOT NULL,
            date TEXT NOT NULL,
            description TEXT NOT NULL,
            is_duplicate INTEGER DEFAULT 0,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)

    # Clear old tables for fresh seed
    cursor.execute("DELETE FROM transactions")
    cursor.execute("DELETE FROM users")

    # Insert Users
    cursor.execute("INSERT INTO users VALUES ('usr_alice', 'Alice Smith', 'alice@example.com')")
    cursor.execute("INSERT INTO users VALUES ('usr_john', 'John Doe', 'john@example.com')")
    cursor.execute("INSERT INTO users VALUES ('usr_sarah', 'Sarah Connor', 'sarah@cyber.io')")

    # Insert Transactions (Including normal and duplicate for John Doe)
    cursor.execute("""
        INSERT INTO transactions VALUES ('tx_101', 'usr_alice', 49.99, 'Completed', '2026-07-20 14:32', 'Monthly Subscription', 0)
    """)
    cursor.execute("""
        INSERT INTO transactions VALUES ('tx_102', 'usr_john', 99.00, 'Completed', '2026-07-25 10:14', 'Annual Enterprise Plan - Inv #8821', 0)
    """)
    cursor.execute("""
        INSERT INTO transactions VALUES ('tx_103', 'usr_john', 99.00, 'Completed', '2026-07-25 10:14', 'Annual Enterprise Plan - Inv #8821 (Duplicate)', 1)
    """)

    conn.commit()
    conn.close()
    print("SQLite database initialized and seeded successfully.")

def check_duplicate_transactions(conn, user_id: str):
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM transactions 
        WHERE user_id = ? AND status = 'Completed' AND (
            is_duplicate = 1 OR
            amount IN (
                SELECT amount FROM transactions 
                WHERE user_id = ? AND status = 'Completed' 
                GROUP BY amount HAVING COUNT(*) > 1
            )
        )
    """, (user_id, user_id))
    return cursor.fetchall()

def mark_transaction_refunded(tx_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE transactions SET status = 'Refunded' WHERE id = ?", (tx_id,))
    conn.commit()
    conn.close()
