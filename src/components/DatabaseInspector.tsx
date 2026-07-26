import React, { useState } from 'react';
import { DatabaseState } from '../types';
import { Database, Users, ShoppingBag, Ticket, Plus, RefreshCw, AlertCircle } from 'lucide-react';

interface DatabaseInspectorProps {
  dbState: DatabaseState;
  onSimulateDuplicate: () => Promise<void>;
  onResetDb: () => void;
  isLoading: boolean;
}

export const DatabaseInspector: React.FC<DatabaseInspectorProps> = ({
  dbState,
  onSimulateDuplicate,
  onResetDb,
  isLoading,
}) => {
  const [activeTable, setActiveTable] = useState<'users' | 'orders' | 'tickets'>('orders');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-600" /> Relational Data Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Real-time query inspection of relational tables: <code className="text-indigo-600 font-mono">users</code>, <code className="text-indigo-600 font-mono">orders</code>, and <code className="text-indigo-600 font-mono">support_tickets</code>.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={onSimulateDuplicate}
            disabled={isLoading}
            className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-xs rounded-xl border border-amber-200 transition-all flex items-center gap-1.5 shadow-2xs"
          >
            <Plus className="w-4 h-4 text-amber-600" />
            <span>Simulate Duplicate Charge ($24.50)</span>
          </button>

          <button
            onClick={onResetDb}
            disabled={isLoading}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold text-xs rounded-xl transition-all flex items-center gap-1.5 shadow-2xs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Reset Database Seed</span>
          </button>
        </div>
      </div>

      {/* Table Selection Tabs */}
      <div className="flex border-b border-slate-200 space-x-2">
        <button
          onClick={() => setActiveTable('orders')}
          className={`pb-3 px-4 font-bold text-xs flex items-center gap-2 border-b-2 transition-all ${
            activeTable === 'orders'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Orders ({dbState.orders ? dbState.orders.length : 0})</span>
        </button>

        <button
          onClick={() => setActiveTable('users')}
          className={`pb-3 px-4 font-bold text-xs flex items-center gap-2 border-b-2 transition-all ${
            activeTable === 'users'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Users ({dbState.users ? dbState.users.length : 0})</span>
        </button>

        <button
          onClick={() => setActiveTable('tickets')}
          className={`pb-3 px-4 font-bold text-xs flex items-center gap-2 border-b-2 transition-all ${
            activeTable === 'tickets'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Ticket className="w-4 h-4" />
          <span>Support Tickets ({dbState.tickets ? dbState.tickets.length : 0})</span>
        </button>
      </div>

      {/* Table Display */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        
        {/* Orders Table */}
        {activeTable === 'orders' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">User ID</th>
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Duplicate Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {(dbState.orders || []).map((ord) => (
                  <tr
                    key={ord.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      ord.is_duplicate ? 'bg-amber-50/70' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 font-bold text-indigo-600">{ord.id}</td>
                    <td className="py-3.5 px-4 text-slate-700 font-semibold">{ord.user_id}</td>
                    <td className="py-3.5 px-4 font-sans text-slate-900 font-semibold">{ord.item_name}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">${ord.amount.toFixed(2)}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold border ${
                          ord.status === 'Delivered'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : ord.status === 'In Transit' || ord.status === 'Preparing'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : ord.status === 'Refunded'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">{ord.date}</td>
                    <td className="py-3.5 px-4 font-sans">
                      {ord.is_duplicate ? (
                        <span className="px-2 py-0.5 text-[10px] bg-amber-100 text-amber-800 border border-amber-200 rounded font-bold flex items-center gap-1 w-fit">
                          <AlertCircle className="w-3 h-3 text-amber-600" /> Duplicate Charge Record
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[10px] font-medium">Standard</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Users Table */}
        {activeTable === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">User ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(dbState.users || []).map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">{u.id}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">{u.name}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">{u.email}</td>
                    <td className="py-3.5 px-4 font-semibold capitalize text-indigo-600">{u.role || 'customer'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tickets Table */}
        {activeTable === 'tickets' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Ticket ID</th>
                  <th className="py-3 px-4">User ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Question</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(dbState.tickets || []).map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">{t.id}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-700 font-semibold">{t.user_id}</td>
                    <td className="py-3.5 px-4 font-semibold text-purple-700">{t.category}</td>
                    <td className="py-3.5 px-4 text-slate-800 max-w-sm truncate font-medium">{t.question}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-mono">{t.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
};

