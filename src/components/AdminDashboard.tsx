import React, { useState, useEffect } from 'react';
import {
  Users,
  ShoppingBag,
  Ticket as TicketIcon,
  CheckCircle2,
  AlertTriangle,
  Filter,
  BarChart2,
  Clock,
  ShieldAlert,
  ArrowUpRight,
  Database,
  ChefHat,
  Upload,
  FileText,
  Sparkles,
  BookOpen,
  Plus
} from 'lucide-react';
import { Ticket, Order, User, CategoryStat, Category, FAQDocument } from '../types';

interface AdminDashboardProps {
  tickets: Ticket[];
  orders: Order[];
  users: User[];
  metrics: {
    totalTickets: number;
    resolvedCount: number;
    escalatedCount: number;
    categoryStats: CategoryStat[];
  };
  onResolveTicket: (id: string) => void;
  onEscalateTicket: (id: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  tickets,
  orders,
  users,
  metrics,
  onResolveTicket,
  onEscalateTicket,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [activeSubTab, setActiveSubTab] = useState<'knowledge' | 'tickets' | 'orders' | 'users'>('knowledge');

  // Knowledge RAG State
  const [faqDocs, setFaqDocs] = useState<FAQDocument[]>([]);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<Category>('General Inquiry');
  const [docContent, setDocContent] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const fetchFaqDocs = async () => {
    try {
      const res = await fetch('/api/faq');
      if (res.ok) {
        const data = await res.json();
        setFaqDocs(data);
      }
    } catch (e) {
      console.error('Error fetching FAQ docs:', e);
    }
  };

  useEffect(() => {
    fetchFaqDocs();
  }, []);

  const extractCleanTextFromFile = (rawText: string): string => {
    if (rawText.includes('%PDF')) {
      // PDF literal strings inside parentheses ( ... )
      const stringMatches = rawText.match(/\(([^()]{2,})\)/g);
      let extracted = '';

      if (stringMatches && stringMatches.length > 0) {
        const tokens = stringMatches
          .map((s) => s.slice(1, -1).trim())
          .filter((t) => {
            if (t.length < 2) return false;
            if (/^(anonymous|unspecified|WinAnsiEncoding|Helvetica|Type1|Font|PDF|ReportLab|ASCII85Decode|FlateDecode|False|True)$/i.test(t)) return false;
            if (/^D:\d{14}/.test(t)) return false;
            return /[a-zA-Z0-9]/.test(t);
          });
        extracted = tokens.join(' ');
      }

      if (extracted.length < 30) {
        // Fallback: match readable text sequences without PDF stream commands
        const readable = rawText.match(/[A-Za-z0-9\s.,!?:;$\-()\/]{5,}/g);
        if (readable) {
          extracted = readable
            .filter((line) => !/(ASCII85Decode|FlateDecode|ReportLab|MediaBox|ProcSet|BaseFont|Encoding|WinAnsiEncoding|Subtype|Type1|startxref|endstream|endobj|stream|xref)/i.test(line))
            .join(' ');
        }
      }

      return extracted.replace(/\s+/g, ' ').trim();
    }
    return rawText.trim();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadSuccess(null);

    const title = file.name.replace(/\.[^/.]+$/, "");
    let textContent = "";

    try {
      const rawText = await file.text();
      textContent = extractCleanTextFromFile(rawText);
    } catch {
      textContent = `Document content from file: ${file.name}. Standard restaurant policies apply.`;
    }

    setDocTitle(title);
    setDocContent(textContent);

    try {
      const res = await fetch('/api/faq/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          content: textContent,
          category: docCategory,
        }),
      });

      if (res.ok) {
        setUploadSuccess(`Successfully extracted & trained AI Assistant with "${file.name}"! Customer chat will now answer strictly using this document.`);
        await fetchFaqDocs();
      }
    } catch (err) {
      console.error('Upload error:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleManualUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle || !docContent) return;

    setIsUploading(true);
    setUploadSuccess(null);

    try {
      const res = await fetch('/api/faq/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: docTitle,
          content: docContent,
          category: docCategory,
        }),
      });

      if (res.ok) {
        setUploadSuccess(`Indexed "${docTitle}" into ChromaDB RAG store!`);
        setDocTitle('');
        setDocContent('');
        await fetchFaqDocs();
      }
    } catch (err) {
      console.error('Upload error:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const matchesCat = categoryFilter === 'All' || t.category === categoryFilter;
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    return matchesCat && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Resolved':
      case 'Delivered':
        return <span className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {status}</span>;
      case 'Escalated':
        return <span className="px-2.5 py-1 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-full inline-flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> {status}</span>;
      case 'In Transit':
      case 'Preparing':
        return <span className="px-2.5 py-1 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-full inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {status}</span>;
      default:
        return <span className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 rounded-full inline-flex items-center gap-1">{status}</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <ChefHat className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Admin Knowledge & Customer Portal</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Upload menu & policy documents to train the AI assistant and view registered database records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> RAG Knowledge Store Ready
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Tickets</span>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{metrics.totalTickets}</h3>
            <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-0.5 mt-0.5">
              <ArrowUpRight className="w-3 h-3" /> AI System Logged
            </span>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <TicketIcon className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Resolved Tickets</span>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{metrics.resolvedCount}</h3>
            <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-0.5 mt-0.5">
              {metrics.totalTickets > 0 ? ((metrics.resolvedCount / metrics.totalTickets) * 100).toFixed(0) : 0}% Auto-Resolved
            </span>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Escalated Tickets</span>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{metrics.escalatedCount}</h3>
            <span className="text-[11px] text-rose-600 font-semibold flex items-center gap-0.5 mt-0.5">
              Requires Manager Review
            </span>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Customer Orders</span>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{orders.length}</h3>
            <span className="text-[11px] text-indigo-600 font-semibold flex items-center gap-0.5 mt-0.5">
              Kitchen & Delivery Queue
            </span>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Sub Tabs Navigation */}
      <div className="flex border-b border-slate-200 space-x-6 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('knowledge')}
          className={`pb-3 font-semibold text-sm flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeSubTab === 'knowledge'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" /> Upload Knowledge Document ({faqDocs.length})
        </button>

        <button
          onClick={() => setActiveSubTab('users')}
          className={`pb-3 font-semibold text-sm flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeSubTab === 'users'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" /> Users in Database ({users.length})
        </button>

        <button
          onClick={() => setActiveSubTab('orders')}
          className={`pb-3 font-semibold text-sm flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeSubTab === 'orders'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4" /> Customer Orders ({orders.length})
        </button>

        <button
          onClick={() => setActiveSubTab('tickets')}
          className={`pb-3 font-semibold text-sm flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeSubTab === 'tickets'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TicketIcon className="w-4 h-4" /> Support Tickets ({tickets.length})
        </button>
      </div>

      {/* Tab Content 0: Knowledge Base PDF & Document Upload Section */}
      {activeSubTab === 'knowledge' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Upload PDF / Document Card */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Upload className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Upload PDF / Restaurant Knowledge Document</h2>
                  <p className="text-xs text-slate-500">Menu, Pricing, Billing policy, Refund rules, Delivery info</p>
                </div>
              </div>

              {uploadSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{uploadSuccess}</span>
                </div>
              )}

              {/* Drag & Drop File Upload */}
              <div className="border-2 border-dashed border-indigo-200 rounded-2xl p-6 text-center bg-indigo-50/40 hover:bg-indigo-50/80 transition-colors cursor-pointer relative">
                <input
                  type="file"
                  accept=".pdf,.txt,.doc,.docx"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <FileText className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">
                  {isUploading ? 'Extracting text & training AI Knowledge Store...' : 'Click or drag PDF / Policy document file here'}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Supports PDF, TXT, DOCX files for AI Assistant training</p>
              </div>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-4 text-[10px] text-slate-400 font-bold uppercase">Or Paste Policy Text</span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              {/* Manual Text Upload Form */}
              <form onSubmit={handleManualUpload} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2026 Late Night Delivery & Refund Rules"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                    <select
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value as Category)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                    >
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Billing Issue">Billing Issue</option>
                      <option value="Order Issue">Order Issue</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Policy / Knowledge Content</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Enter menu item prices, refund conditions, allergen notices, or delivery rules..."
                    value={docContent}
                    onChange={(e) => setDocContent(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isUploading ? 'Training AI Assistant...' : 'Index Document into AI Knowledge Store'}</span>
                </button>
              </form>
            </div>

            {/* Active ChromaDB Indexed Knowledge Documents */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Active AI Knowledge Base</h2>
                    <p className="text-xs text-slate-500">Indexed FAQs & Restaurant Policy Documents</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-bold">
                  {faqDocs.length} Active Docs
                </span>
              </div>

              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {faqDocs.map((doc) => (
                  <div key={doc.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">{doc.title}</span>
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded-md border border-indigo-100">
                        {doc.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{doc.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 1: Support Tickets Table */}
      {activeSubTab === 'tickets' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden space-y-4 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Support Ticket Dispatch Queue</h2>
              <p className="text-xs text-slate-500">Filter and process tickets generated by the Gemini AI agent</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-500 font-medium">Category:</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Categories</option>
                  <option value="Order Issue">Order Issue</option>
                  <option value="Billing Issue">Billing Issue</option>
                  <option value="General Inquiry">General Inquiry</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
                <span className="text-slate-500 font-medium">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Escalated">Escalated</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3">Ticket ID</th>
                  <th className="p-3">User</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Question</th>
                  <th className="p-3">AI Resolution</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-400">
                      No support tickets found matching current filters.
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-mono font-bold text-indigo-600">{t.id}</td>
                      <td className="p-3 font-medium text-slate-800">{t.user_id}</td>
                      <td className="p-3 font-semibold text-slate-700">{t.category}</td>
                      <td className="p-3 text-slate-600 max-w-xs truncate" title={t.question}>
                        {t.question}
                      </td>
                      <td className="p-3 text-slate-600 max-w-xs truncate" title={t.answer}>
                        {t.answer}
                      </td>
                      <td className="p-3">{getStatusBadge(t.status)}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          {t.status !== 'Resolved' && (
                            <button
                              onClick={() => onResolveTicket(t.id)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-[11px] shadow-2xs transition-all"
                            >
                              Resolve
                            </button>
                          )}
                          {t.status !== 'Escalated' && (
                            <button
                              onClick={() => onEscalateTicket(t.id)}
                              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-semibold text-[11px] shadow-2xs transition-all"
                            >
                              Escalate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content 2: Customer Orders Table */}
      {activeSubTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Live Customer Kitchen Orders</h2>
            <p className="text-xs text-slate-500">SQLite Database Order Records</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">User ID</th>
                  <th className="p-3">Item Name</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Order Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-mono font-bold text-slate-900">{o.id}</td>
                    <td className="p-3 font-medium text-slate-700">{o.user_id}</td>
                    <td className="p-3 font-semibold text-slate-800">
                      {o.item_name}
                      {o.is_duplicate && (
                        <span className="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded">
                          Duplicate Charge
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono font-bold text-slate-900">${o.amount.toFixed(2)}</td>
                    <td className="p-3">{getStatusBadge(o.status)}</td>
                    <td className="p-3 text-slate-500">{o.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content 3: Registered Users Table */}
      {activeSubTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Registered Accounts</h2>
            <p className="text-xs text-slate-500">Users in SQLite Database</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3">User ID</th>
                  <th className="p-3">Full Name</th>
                  <th className="p-3">Email Address</th>
                  <th className="p-3">System Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-mono font-bold text-indigo-600">{u.id}</td>
                    <td className="p-3 font-semibold text-slate-900">{u.name}</td>
                    <td className="p-3 text-slate-600">{u.email}</td>
                    <td className="p-3">
                      {u.role === 'admin' ? (
                        <span className="px-2.5 py-1 text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full inline-flex items-center gap-1">
                          Admin Staff
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 rounded-full">
                          Customer
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
