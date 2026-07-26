export type UserRole = 'admin' | 'customer';

export type Category = 'Order Issue' | 'Billing Issue' | 'General Inquiry';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string;
}

export interface Order {
  id: string;
  user_id: string;
  item_name: string;
  amount: number;
  status: 'Pending' | 'Preparing' | 'In Transit' | 'Delivered' | 'Cancelled';
  date: string;
  is_duplicate?: boolean;
}

export interface Ticket {
  id: string;
  user_id: string;
  category: Category;
  question: string;
  answer: string;
  status: 'Resolved' | 'Escalated' | 'Pending';
  rag_context: string[];
  execution_trace: string[];
  created_at: string;
}

export interface FAQDocument {
  id: string;
  category: Category;
  title: string;
  content: string;
}

export interface ChatMessage {
  id: string;
  ticket_id?: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
  category?: Category;
  confidence?: number;
  rag_docs?: string[];
  execution_trace?: string[];
  status?: 'Resolved' | 'Escalated' | 'Pending';
  agent_name?: string;
  order_details?: Order;
  refund_details?: {
    refunded: boolean;
    amount?: number;
    transaction_id?: string;
    message: string;
  };
}

export interface CategoryStat {
  category: Category;
  count: number;
  resolved: number;
  escalated: number;
  color: string;
}

export interface DatabaseState {
  users: User[];
  orders: Order[];
  tickets: Ticket[];
}

export interface AuthState {
  user: User | null;
  token: string | null;
}

