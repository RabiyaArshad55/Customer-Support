import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ChatWorkspace } from './components/ChatWorkspace';
import { AdminDashboard } from './components/AdminDashboard';
import { DatabaseInspector } from './components/DatabaseInspector';
import { PythonExport } from './components/PythonExport';
import { AuthModal } from './components/AuthModal';
import { User, ChatMessage, Ticket, DatabaseState, CategoryStat, Order } from './types';

const DEFAULT_USERS: User[] = [
  { id: 'usr_john', name: 'John Doe', email: 'john@restaurant.com', role: 'customer' },
  { id: 'usr_admin', name: 'Admin Manager', email: 'admin@restaurant.com', role: 'admin' },
  { id: 'usr_alice', name: 'Alice Smith', email: 'alice@restaurant.com', role: 'customer' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'admin' | 'database' | 'python'>('chat');
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('bistro_current_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  const [authToken, setAuthToken] = useState<string | null>(() => localStorage.getItem('bistro_auth_token'));
  const [showAuthModal, setShowAuthModal] = useState<boolean>(() => !localStorage.getItem('bistro_current_user'));

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('bistro_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('bistro_current_user');
    }
  }, [currentUser]);
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_1',
      sender: 'agent',
      text: `Welcome to Bistro Gourmet AI Customer Support! 🍽️

How can I help you today? Try asking:
1. 🛵 "Where is my order? Is it on the way?" (Triggers Order Tracker Agent)
2. 💳 "I was charged twice for my burger" (Triggers Billing Agent & SQLite ledger refund)
3. 🍕 "Do you have gluten-free pizza crust options?" (Triggers Restaurant FAQ RAG)`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      category: 'General Inquiry',
      ticket_id: 'TCK-2026-RST1',
      agent_name: 'Bistro Gourmet Router',
      rag_docs: [
        '[FAQ: Order & Allergen Policy] We prepare fresh meals on order. Gluten-free crusts & vegan cheeses are available on request.'
      ],
      execution_trace: [
        '[System] Bistro Gourmet Multi-Agent System online.',
        '[Database] SQLite orders & users database loaded.',
        '[RAG] ChromaDB Restaurant Knowledge Base initialized.'
      ]
    }
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [metrics, setMetrics] = useState<{
    totalTickets: number;
    resolvedCount: number;
    escalatedCount: number;
    categoryStats: CategoryStat[];
  }>({
    totalTickets: 0,
    resolvedCount: 0,
    escalatedCount: 0,
    categoryStats: [
      { category: 'Order Issue', count: 0, resolved: 0, escalated: 0, color: '#3b82f6' },
      { category: 'Billing Issue', count: 0, resolved: 0, escalated: 0, color: '#f59e0b' },
      { category: 'General Inquiry', count: 0, resolved: 0, escalated: 0, color: '#10b981' },
    ],
  });

  const [dbState, setDbState] = useState<DatabaseState>({
    users: DEFAULT_USERS,
    orders: [],
    tickets: [],
  });

  // Fetch initial telemetry and database state
  const fetchDbState = async () => {
    try {
      const res = await fetch('/api/database');
      if (res.ok) {
        const data = await res.json();
        setDbState(data);
        if (data.users && data.users.length > 0) {
          setUsers(data.users);
        }
        if (data.orders) {
          setOrders(data.orders);
        }
      }
    } catch (e) {
      console.error('Error fetching database state:', e);
    }
  };

  const fetchTicketsAndMetrics = async () => {
    try {
      const res = await fetch('/api/tickets');
      if (res.ok) {
        const data = await res.json();
        setTickets(data.tickets || []);
        if (data.metrics) {
          setMetrics(data.metrics);
        }
      }
    } catch (e) {
      console.error('Error fetching metrics:', e);
    }
  };

  useEffect(() => {
    fetchDbState();
    fetchTicketsAndMetrics();
  }, []);

  // Ensure customer role stays on chat view
  useEffect(() => {
    if (currentUser && currentUser.role === 'customer' && activeTab !== 'chat') {
      setActiveTab('chat');
    }
  }, [currentUser, activeTab]);

  // Handle user login success from AuthModal
  const handleLoginSuccess = (user: User, token: string) => {
    setCurrentUser(user);
    setAuthToken(token);
    localStorage.setItem('bistro_current_user', JSON.stringify(user));
    localStorage.setItem('bistro_auth_token', token);
    setShowAuthModal(false);

    setUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      return exists ? prev : [user, ...prev];
    });

    if (user.role === 'admin') {
      setActiveTab('admin');
    } else {
      setActiveTab('chat');
    }

    fetchDbState();
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    localStorage.removeItem('bistro_current_user');
    localStorage.removeItem('bistro_auth_token');
    setShowAuthModal(true);
  };

  // Handle user chat message
  const handleSendMessage = async (text: string) => {
    const userMsgId = `user_${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          userId: currentUser ? currentUser.id : 'usr_john',
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const data = await res.json();

      const agentMsg: ChatMessage = {
        id: `agent_${Date.now()}`,
        ticket_id: data.ticket?.id,
        sender: 'agent',
        text: data.responseMessage,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        category: data.category,
        confidence: data.confidence,
        agent_name: data.agentName,
        order_details: data.orderDetails,
        refund_details: data.refundDetails,
        rag_docs: data.ragDocs,
        execution_trace: data.executionTrace,
        status: data.ticket?.status || 'Resolved',
      };

      setMessages((prev) => [...prev, agentMsg]);

      // Refresh database & metrics in real-time
      await fetchDbState();
      await fetchTicketsAndMetrics();
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMsg: ChatMessage = {
        id: `err_${Date.now()}`,
        sender: 'agent',
        text: `Sorry, an error occurred while processing your request: ${err.message || 'Server error'}. Please try again.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        category: 'General Inquiry',
        agent_name: 'Bistro Gourmet Monitor',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Resolve ticket
  const handleResolveTicket = async (ticketId: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/resolve`, { method: 'POST' });
      if (res.ok) {
        setMessages((prev) =>
          prev.map((m) => (m.ticket_id === ticketId ? { ...m, status: 'Resolved' } : m))
        );
        await fetchTicketsAndMetrics();
        await fetchDbState();
      }
    } catch (e) {
      console.error('Resolve ticket error:', e);
    }
  };

  // Escalate ticket to human manager
  const handleEscalateTicket = async (ticketId: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/escalate`, { method: 'POST' });
      if (res.ok) {
        setMessages((prev) =>
          prev.map((m) => (m.ticket_id === ticketId ? { ...m, status: 'Escalated' } : m))
        );
        await fetchTicketsAndMetrics();
        await fetchDbState();
      }
    } catch (e) {
      console.error('Escalation error:', e);
    }
  };

  // Simulate duplicate charge
  const handleSimulateDuplicate = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/database/simulate-duplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser ? currentUser.id : 'usr_john' }),
      });
      if (res.ok) {
        await fetchDbState();
      }
    } catch (e) {
      console.error('Simulate duplicate error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset database
  const handleResetDb = async () => {
    setIsResetting(true);
    try {
      const res = await fetch('/api/database/reset', { method: 'POST' });
      if (res.ok) {
        await fetchDbState();
        await fetchTicketsAndMetrics();
      }
    } catch (e) {
      console.error('Reset DB error:', e);
    } finally {
      setIsResetting(false);
    }
  };

  const activeCustomerOrder = currentUser ? orders.find((o) => o.user_id === currentUser.id) : undefined;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Header Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        setCurrentUser={(u) => {
          setCurrentUser(u);
          localStorage.setItem('bistro_current_user', JSON.stringify(u));
        }}
        users={users}
        onOpenAuth={() => setShowAuthModal(true)}
        onLogout={handleLogout}
        onResetDb={handleResetDb}
        isResetting={isResetting}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {activeTab === 'chat' && (
          <ChatWorkspace
            messages={messages}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            currentUser={currentUser}
            onEscalateTicket={handleEscalateTicket}
            onSimulateDuplicate={handleSimulateDuplicate}
            activeOrder={activeCustomerOrder}
          />
        )}

        {activeTab === 'admin' && (
          <AdminDashboard
            tickets={tickets}
            orders={orders}
            users={users}
            metrics={metrics}
            onResolveTicket={handleResolveTicket}
            onEscalateTicket={handleEscalateTicket}
          />
        )}

        {activeTab === 'database' && (
          <DatabaseInspector
            dbState={dbState}
            onSimulateDuplicate={handleSimulateDuplicate}
            onResetDb={handleResetDb}
            isLoading={isLoading}
          />
        )}

        {activeTab === 'python' && <PythonExport />}
      </main>

      {/* Auth Modal Popup */}
      {showAuthModal && (
        <AuthModal
          onLoginSuccess={handleLoginSuccess}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            Bistro Gourmet AI Customer Support System
          </div>
          <div className="flex items-center space-x-3 text-slate-500 font-medium">
            <span>24/7 Virtual Host</span>
            <span>•</span>
            <span>Order Tracking & Refunds</span>
            <span>•</span>
            <span>Gourmet Dining Assistance</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
