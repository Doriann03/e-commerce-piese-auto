'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { toast, Toaster } from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface Order {
  id: string;
  customer_name: string;
  customer_email: string;
  shipping_address: string;
  total_amount: number;
  status: string;
  created_at: string;
}

export default function AdminDashboard() {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [pin, setPin] = useState('');
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const fetchOrders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Eroare la încărcarea comenzilor');
      console.error(error);
    } else {
      setOrders(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isAuthorized) {
      setTimeout(() => {
        fetchOrders();
      }, 0);
    }
  }, [isAuthorized]);

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    const originalOrders = [...orders];
    
    setOrders(orders.map(order => 
      order.id === orderId ? { ...order, status: newStatus } : order
    ));

    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId);

    if (error) {
      setOrders(originalOrders);
      toast.error('Nu s-a putut schimba statusul!');
      console.error(error);
    } else {
      toast.success('Status actualizat cu succes!');
    }
  };

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = { 
      year: 'numeric', month: 'short', day: 'numeric', 
      hour: '2-digit', minute: '2-digit' 
    };
    return new Date(dateString).toLocaleDateString('ro-RO', options);
  };

  // Ecranul de Securitate
  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
        <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl border border-gray-700 w-96 text-center">
          <div className="text-4xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold mb-6">Acces Restricționat</h2>
          <p className="text-gray-400 mb-6">Introdu PIN-ul de vânzător pentru a continua.</p>
          <input 
            type="password" 
            maxLength={4}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              // PIN-ul secret
              if (e.target.value === '1234') {
                setIsAuthorized(true);
              }
            }}
            placeholder="****"
            className="w-full p-4 bg-gray-700 border border-gray-600 rounded-xl text-center text-3xl tracking-[1em] focus:outline-none focus:border-blue-500 text-white"
          />
          <button 
            onClick={() => router.push('/')} 
            className="mt-8 text-sm text-gray-500 hover:text-white transition"
          >
            ← Înapoi la magazin
          </button>
        </div>
      </div>
    );
  }

  // Ecranul de Admin
  if (loading) return <div className="p-10 text-center text-xl text-gray-900">Se încarcă panoul de administrare...</div>;

  return (
    <main className="min-h-screen p-10 bg-gray-100 text-gray-900">
      <Toaster />
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            ⚙️ Panou de Administrare - Vânzător
          </h1>
          <button 
            onClick={() => router.push('/')} 
            className="text-blue-600 hover:underline font-medium"
          >
            Ieși din panou
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-800 text-white text-sm uppercase tracking-wider">
                  <th className="p-4">ID Comandă</th>
                  <th className="p-4">Client</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Data</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Acțiune</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-gray-500">
                      Nu există comenzi momentan.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50 transition">
                      <td className="p-4 font-mono text-xs text-gray-500">
                        {order.id.split('-')[0]}...
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-gray-900">{order.customer_name}</div>
                        <div className="text-sm text-gray-500">{order.customer_email}</div>
                      </td>
                      <td className="p-4 font-bold text-blue-600">
                        {order.total_amount} RON
                      </td>
                      <td className="p-4 text-sm text-gray-600">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          order.status === 'Livrat' ? 'bg-green-100 text-green-700' : 
                          order.status === 'Anulat' ? 'bg-red-100 text-red-700' : 
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <select
                          value={order.status}
                          onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                          className="p-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white text-gray-900"
                        >
                          <option value="În procesare">În procesare</option>
                          <option value="Expediat">Expediat</option>
                          <option value="Livrat">Livrat</option>
                          <option value="Anulat">Anulat</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}