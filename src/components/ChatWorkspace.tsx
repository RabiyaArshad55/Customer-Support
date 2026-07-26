import React, { useState } from 'react';
import {
  Send,
  Bot,
  User as UserIcon,
  Sparkles,
  CreditCard,
  Utensils,
  ShoppingBag,
  Clock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Terminal,
  UserCheck,
  Zap,
  ArrowRight,
  ArrowUpRight,
  ChefHat
} from 'lucide-react';
import { ChatMessage, Category, User, Order } from '../types';

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  isLoading: boolean;
  currentUser: User | null;
  onEscalateTicket: (ticketId: string) => Promise<void>;
  onSimulateDuplicate: () => Promise<void>;
  activeOrder?: Order;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  messages,
  onSendMessage,
  isLoading,
  currentUser,
  onEscalateTicket,
  onSimulateDuplicate,
  activeOrder,
}) => {
  const [inputText, setInputText] = useState('');
  const [expandedRagIndex, setExpandedRagIndex] = useState<number | null>(null);
  const [expandedTraceIndex, setExpandedTraceIndex] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;
    const msg = inputText;
    setInputText('');
    await onSendMessage(msg);
  };

  const samplePrompts = [
    {
      title: 'Order Status Query',
      query: 'Where is my order? Is it on the way?',
      category: 'Order Issue' as Category,
      icon: ShoppingBag,
      color: 'border-sky-200 text-sky-900 bg-sky-50/80 hover:bg-sky-100/80',
      description: 'Checks SQLite order database & active delivery tracking'
    },
    {
      title: 'Duplicate Charge Test',
      query: 'I was charged twice for my burger order',
      category: 'Billing Issue' as Category,
      icon: CreditCard,
      color: 'border-amber-200 text-amber-900 bg-amber-50/80 hover:bg-amber-100/80',
      description: 'Verifies SQLite billing ledger -> Auto duplicate refund'
    },
    {
      title: 'Gluten-Free & Allergens',
      query: 'Do you have gluten-free pizza crust or vegan options?',
      category: 'General Inquiry' as Category,
      icon: Utensils,
      color: 'border-emerald-200 text-emerald-900 bg-emerald-50/80 hover:bg-emerald-100/80',
      description: 'Retrieves ChromaDB RAG Restaurant FAQ context'
    },
    {
      title: 'Hours & Delivery Policy',
      query: 'What are your opening hours and delivery radius?',
      category: 'General Inquiry' as Category,
      icon: Clock,
      color: 'border-purple-200 text-purple-900 bg-purple-50/80 hover:bg-purple-100/80',
      description: 'Queries RAG Knowledge Base for location & timing rules'
    }
  ];

  const getCategoryBadge = (category?: Category) => {
    switch (category) {
      case 'Order Issue':
        return (
          <span className="px-2 py-0.5 text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 rounded-full flex items-center gap-1">
            <ShoppingBag className="w-3 h-3" /> Order Tracker Agent
          </span>
        );
      case 'Billing Issue':
        return (
          <span className="px-2 py-0.5 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-full flex items-center gap-1">
            <CreditCard className="w-3 h-3" /> Billing Agent
          </span>
        );
      case 'General Inquiry':
        return (
          <span className="px-2 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full flex items-center gap-1">
            <ChefHat className="w-3 h-3" /> Restaurant Agent
          </span>
        );
      default:
        return null;
    }
  };

  const getStepProgress = (status?: string) => {
    switch (status) {
      case 'Pending': return 25;
      case 'Preparing': return 50;
      case 'In Transit': return 75;
      case 'Delivered': return 100;
      default: return 50;
    }
  };

  const isCustomerOnly = !currentUser || currentUser.role === 'customer';

  if (isCustomerOnly) {
    return (
      <div className="flex flex-col h-[calc(100vh-4.2rem)] bg-white text-slate-900 font-sans">
        {/* ChatGPT Top Bar */}
        <div className="h-13 px-4 sm:px-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white z-10">
          <div className="flex items-center space-x-2">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-slate-100 text-slate-800 font-bold text-sm transition-colors">
              <span className="flex items-center gap-1.5 text-slate-900 font-semibold">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                Customer Support Agent
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60 ml-1">
                3.6 Flash
              </span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-500 font-medium hidden sm:inline">
              Logged in as <strong className="text-slate-800">{currentUser ? currentUser.name : 'Guest Customer'}</strong>
            </span>
          </div>
        </div>

        {/* ChatGPT Scrollable Chat Body */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Empty State / Starter Suggestions */}
            {messages.length <= 1 && (
              <div className="pt-8 pb-4 text-center space-y-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-600 text-white shadow-xs">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-900">What can I help with today?</h2>
                  <p className="text-xs text-slate-500 mt-1">Ask anything about your orders, restaurant menu, or billing support.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-left max-w-2xl mx-auto">
                  <button
                    onClick={() => onSendMessage("Where is my order? Is it on the way?")}
                    className="p-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 rounded-2xl text-xs text-slate-800 transition-all shadow-2xs group flex flex-col justify-between h-24"
                  >
                    <span className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      Track My Active Order
                    </span>
                    <span className="text-slate-500 text-[11px]">Check real-time delivery status and estimated arrival</span>
                  </button>

                  <button
                    onClick={() => onSendMessage("I was charged twice for my order, please refund")}
                    className="p-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 rounded-2xl text-xs text-slate-800 transition-all shadow-2xs group flex flex-col justify-between h-24"
                  >
                    <span className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      Resolve Duplicate Charge
                    </span>
                    <span className="text-slate-500 text-[11px]">Auto-verify double charges in SQLite ledger & initiate refund</span>
                  </button>

                  <button
                    onClick={() => onSendMessage("Do you have gluten-free or vegan options on the menu?")}
                    className="p-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 rounded-2xl text-xs text-slate-800 transition-all shadow-2xs group flex flex-col justify-between h-24"
                  >
                    <span className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      Allergen & Menu FAQ
                    </span>
                    <span className="text-slate-500 text-[11px]">Query ChromaDB RAG store for gluten-free crusts & vegan options</span>
                  </button>

                  <button
                    onClick={() => onSendMessage("What are your restaurant opening hours and delivery policies?")}
                    className="p-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 rounded-2xl text-xs text-slate-800 transition-all shadow-2xs group flex flex-col justify-between h-24"
                  >
                    <span className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      Opening Hours & Delivery
                    </span>
                    <span className="text-slate-500 text-[11px]">Retrieve exact business hours and delivery coverage radius</span>
                  </button>
                </div>
              </div>
            )}

            {/* Conversation Messages */}
            {messages.map((msg, index) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={msg.id || index} className="py-2">
                  {isUser ? (
                    <div className="flex justify-end">
                      <div className="bg-slate-100 text-slate-900 font-normal px-4 py-2.5 rounded-3xl max-w-[80%] text-sm leading-relaxed shadow-2xs">
                        {msg.text}
                      </div>
                    </div>
                  ) : (
                    <div className="flex space-x-3 text-slate-900 max-w-3xl">
                      <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div className="flex-1 space-y-2 text-sm leading-relaxed pt-0.5">
                        <div className="font-semibold text-xs text-slate-900 flex items-center gap-2">
                          <span>Bistro Gourmet AI</span>
                          <span className="text-[10px] text-slate-400 font-normal">{msg.timestamp}</span>
                        </div>
                        
                        <div className="text-slate-800 whitespace-pre-wrap">{msg.text}</div>

                        {msg.order_details && (
                          <div className="p-3 bg-sky-50 border border-sky-200 rounded-2xl text-xs space-y-1 mt-2">
                            <div className="font-bold text-sky-900 flex items-center gap-1.5">
                              <ShoppingBag className="w-4 h-4 text-sky-600" /> Order Found: #{msg.order_details.id}
                            </div>
                            <p className="text-sky-800">
                              {msg.order_details.item_name} • Status: <strong>{msg.order_details.status}</strong>
                            </p>
                          </div>
                        )}

                        {msg.refund_details && (
                          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs space-y-1 mt-2 text-emerald-900">
                            <div className="font-bold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {msg.refund_details.message}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex space-x-3 py-2">
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 animate-pulse">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="flex items-center space-x-1.5 pt-1.5">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ChatGPT Bottom Floating Input Box */}
        <div className="p-4 bg-white shrink-0">
          <div className="max-w-3xl mx-auto">
            <form
              onSubmit={handleSubmit}
              className="relative flex items-center bg-white border border-slate-300 rounded-3xl p-1.5 shadow-sm focus-within:border-slate-400 focus-within:ring-1 focus-within:ring-slate-400 transition-all"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Message Bistro Gourmet AI..."
                disabled={isLoading}
                className="w-full pl-4 pr-12 py-2.5 text-sm bg-transparent text-slate-900 placeholder-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading || !inputText.trim()}
                className="absolute right-2 p-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-slate-900 text-white rounded-full transition-all"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </form>
            <p className="text-[11px] text-center text-slate-400 mt-2">
              Bistro Gourmet AI can process orders, refunds, and menu inquiries. Verify details with staff.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Sidebar: Active Order Tracker & Quick Scenarios */}
        <div className="lg:col-span-4 space-y-6">
          {/* Active Order Card */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-5 shadow-lg relative overflow-hidden border border-indigo-700/50">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                <ChefHat className="w-4 h-4 text-amber-300" /> Active Restaurant Order
              </span>
              <span className="px-2.5 py-0.5 text-[10px] font-mono font-bold bg-amber-400 text-slate-950 rounded-full">
                {activeOrder ? activeOrder.status : 'In Transit'}
              </span>
            </div>

            <h3 className="text-base font-bold text-white tracking-tight">
              {activeOrder ? activeOrder.item_name : 'Gourmet Truffle Burger & Garlic Fries'}
            </h3>
            <p className="text-xs text-indigo-200 mt-0.5">
              Order ID: <span className="font-mono text-white font-bold">{activeOrder ? activeOrder.id : 'ORD-8821'}</span> • ${activeOrder ? activeOrder.amount.toFixed(2) : '24.50'}
            </p>

            {/* Visual Order Progress Bar */}
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-[10px] font-semibold text-indigo-200">
                <span>Pending</span>
                <span>Preparing</span>
                <span className="text-amber-300 font-bold">In Transit</span>
                <span>Delivered</span>
              </div>
              <div className="w-full h-2 bg-indigo-950/80 rounded-full overflow-hidden border border-indigo-700/50">
                <div
                  className="h-full bg-gradient-to-r from-indigo-400 via-amber-300 to-emerald-400 transition-all duration-500 rounded-full"
                  style={{ width: `${getStepProgress(activeOrder?.status || 'In Transit')}%` }}
                ></div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-indigo-800/60 flex items-center justify-between text-xs text-indigo-200">
              <span className="text-[11px]">Estimated Arrival: 10-15 mins</span>
              <button
                onClick={() => onSendMessage("Where is my order? Is it on the way?")}
                className="text-xs font-bold text-amber-300 hover:text-amber-200 underline"
              >
                Track Live
              </button>
            </div>
          </div>

          {/* Quick Restaurant Scenarios */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <Zap className="w-4 h-4 text-indigo-600" /> Restaurant AI Test Queries
              </h2>
              <span className="text-[10px] font-semibold text-slate-400">Click to run</span>
            </div>

            <div className="space-y-2.5">
              {samplePrompts.map((p, idx) => {
                const IconComp = p.icon;
                return (
                  <button
                    key={idx}
                    onClick={() => onSendMessage(p.query)}
                    disabled={isLoading}
                    className={`w-full text-left p-3 rounded-2xl border transition-all text-xs flex flex-col space-y-1 ${p.color}`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="flex items-center gap-1.5">
                        <IconComp className="w-3.5 h-3.5" />
                        {p.title}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                    </div>
                    <p className="text-[11px] text-slate-700 font-normal line-clamp-1 italic">
                      "{p.query}"
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Customer Account & Duplicate Charge Tester */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-indigo-600" /> Customer Session
              </h3>
              <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-bold">
                {currentUser.name}
              </span>
            </div>

            <div className="text-xs text-slate-700 space-y-1 mb-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex justify-between">
                <span className="text-slate-500">Email:</span>
                <span className="font-mono text-slate-700">{currentUser.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Role:</span>
                <span className="font-semibold text-indigo-600 capitalize">{currentUser.role}</span>
              </div>
            </div>

            <button
              onClick={onSimulateDuplicate}
              className="w-full py-2 px-3 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-2xl transition-colors flex items-center justify-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Simulate Duplicate Charge in SQLite
            </button>
          </div>
        </div>

        {/* Center: Main ChatGPT-Style AI Chat Workspace */}
        <div className="lg:col-span-8 flex flex-col bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm min-h-[600px] max-h-[750px]">
          
          {/* Chat Header */}
          <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Bistro Gourmet AI Support Assistant</h3>
                <p className="text-xs text-slate-500">Gemini 3.6 Flash Router • Order Ledger Check • ChromaDB RAG</p>
              </div>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-bold flex items-center gap-1">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span> Live Agent
              </span>
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
            {messages.map((msg, index) => {
              const isUser = msg.sender === 'user';
              const isExpandedRag = expandedRagIndex === index;
              const isExpandedTrace = expandedTraceIndex === index;

              return (
                <div
                  key={msg.id || index}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-2`}
                >
                  {/* Sender Name & Meta */}
                  <div className="flex items-center space-x-2 text-xs text-slate-500 px-1">
                    {!isUser && (
                      <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-2xs">
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <span className="font-bold text-slate-800">
                      {isUser ? currentUser.name : msg.agent_name || 'AI Assistant'}
                    </span>
                    <span className="text-[10px] text-slate-400">{msg.timestamp}</span>

                    {!isUser && msg.category && getCategoryBadge(msg.category)}
                    {!isUser && msg.ticket_id && (
                      <span className="text-[10px] font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-full border border-slate-200 font-medium">
                        {msg.ticket_id}
                      </span>
                    )}
                  </div>

                  {/* Message Content Box */}
                  <div
                    className={`max-w-[88%] rounded-3xl p-4 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-tr-none shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-xs space-y-3'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.text}</div>

                    {/* Order Details Banner if returned by agent */}
                    {!isUser && msg.order_details && (
                      <div className="p-3 bg-sky-50 border border-sky-200 rounded-2xl text-xs space-y-1">
                        <div className="font-bold text-sky-900 flex items-center gap-1.5">
                          <ShoppingBag className="w-4 h-4 text-sky-600" /> Order Lookup Found: {msg.order_details.id}
                        </div>
                        <p className="text-sky-800">
                          Item: <strong>{msg.order_details.item_name}</strong> • Amount: <strong>${msg.order_details.amount.toFixed(2)}</strong>
                        </p>
                      </div>
                    )}

                    {/* Refund Banner Alert if applicable */}
                    {!isUser && msg.refund_details && (
                      <div
                        className={`mt-3 p-3 rounded-2xl border text-xs flex items-start space-x-2.5 ${
                          msg.refund_details.refunded
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />
                        <div>
                          <div className="font-bold text-slate-900">
                            Refund Status: {msg.refund_details.message}
                          </div>
                          {msg.refund_details.refunded && (
                            <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                              Amount: ${msg.refund_details.amount?.toFixed(2)} • Reference: REF-{msg.refund_details.transaction_id}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Expandable Accordions for RAG Context & Execution Trace */}
                    {!isUser && (
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
                        {/* RAG Context Button */}
                        {msg.rag_docs && msg.rag_docs.length > 0 && (
                          <button
                            onClick={() => setExpandedRagIndex(isExpandedRag ? null : index)}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl border border-indigo-200 flex items-center space-x-1.5 transition-colors text-[11px] font-semibold"
                          >
                            <FileText className="w-3.5 h-3.5 text-indigo-600" />
                            <span>RAG FAQ Context ({msg.rag_docs.length})</span>
                            {isExpandedRag ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        )}

                        {/* System Trace Button */}
                        {msg.execution_trace && msg.execution_trace.length > 0 && (
                          <button
                            onClick={() => setExpandedTraceIndex(isExpandedTrace ? null : index)}
                            className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl border border-purple-200 flex items-center space-x-1.5 transition-colors text-[11px] font-semibold"
                          >
                            <Terminal className="w-3.5 h-3.5 text-purple-600" />
                            <span>Agent Trace</span>
                            {isExpandedTrace ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        )}

                        {/* Escalate to Human Button */}
                        {msg.ticket_id && (
                          <button
                            onClick={() => onEscalateTicket(msg.ticket_id!)}
                            disabled={msg.status === 'Escalated'}
                            className={`px-2.5 py-1 rounded-xl border transition-colors flex items-center space-x-1.5 text-[11px] font-semibold ml-auto ${
                              msg.status === 'Escalated'
                                ? 'bg-amber-50 text-amber-800 border-amber-200 cursor-default'
                                : 'bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-800 border-slate-200 hover:border-amber-200'
                            }`}
                          >
                            <UserCheck className="w-3.5 h-3.5 text-amber-600" />
                            <span>{msg.status === 'Escalated' ? 'Escalated to Manager' : 'Escalate to Manager'}</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* RAG Context Content Box */}
                    {!isUser && isExpandedRag && msg.rag_docs && (
                      <div className="mt-2 p-3 bg-white rounded-2xl border-l-4 border-l-indigo-600 border border-slate-200 text-xs space-y-2 shadow-2xs">
                        <div className="font-bold text-indigo-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                          <FileText className="w-3.5 h-3.5 text-indigo-600" /> ChromaDB RAG Vector Matches
                        </div>
                        {msg.rag_docs.map((doc, dIdx) => (
                          <div key={dIdx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-700">
                            {doc}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Execution Trace Content Box */}
                    {!isUser && isExpandedTrace && msg.execution_trace && (
                      <div className="mt-2 p-3 bg-slate-900 rounded-2xl border border-slate-800 text-xs space-y-1.5 font-mono text-slate-200 shadow-sm">
                        <div className="font-bold text-purple-400 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                          <Terminal className="w-3.5 h-3.5" /> Swarm Execution Trace
                        </div>
                        {msg.execution_trace.map((step, sIdx) => (
                          <div key={sIdx} className="text-[11px] text-slate-300 pl-2 border-l-2 border-purple-500/50">
                            {step}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-center space-x-3 text-slate-600 text-xs p-3 bg-white rounded-2xl border border-slate-200 shadow-xs max-w-sm">
                <div className="w-6 h-6 rounded-xl bg-indigo-600 flex items-center justify-center animate-pulse text-white">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-800">Chef AI Assistant Thinking...</div>
                  <div className="text-[11px] text-slate-500">Gemini Router &rarr; SQLite Check &rarr; Synthesis</div>
                </div>
              </div>
            )}
          </div>

          {/* Input Form */}
          <div className="p-4 bg-white border-t border-slate-200">
            <form onSubmit={handleSubmit} className="flex items-center space-x-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder='Ask about your order, double charge, menu, or opening hours...'
                disabled={isLoading}
                className="flex-1 bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 text-sm rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
              />
              <button
                type="submit"
                disabled={isLoading || !inputText.trim()}
                className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm rounded-2xl transition-all shadow-sm flex items-center space-x-1.5 shrink-0"
              >
                <span>Send</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
};

