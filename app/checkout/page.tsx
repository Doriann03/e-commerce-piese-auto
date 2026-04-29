'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { toast, Toaster } from 'react-hot-toast';

interface Product {
  id: string;
  name: string;
  price: number;
  image_url: string;
  stock?: number;
}

export default function CheckoutPage() {
  const [cart, setCart] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [user, setUser] = useState<any>(null); // Stare pentru utilizator
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    address: '',
    cardName: '',
    cardNumber: '',
    cardExpiry: '',
    cardCvc: ''
  });

  useEffect(() => {
    // Preluăm utilizatorul logat pentru a-i asocia comanda
    const checkUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUser(data.user);
        // Completăm automat email-ul în formular dacă e logat
        setFormData(prev => ({ ...prev, email: data.user!.email || '' }));
      }
    };
    checkUser();

    // Încărcăm coșul
    const savedCart = localStorage.getItem('autoCart');
    if (savedCart) {
      setTimeout(() => {
        setCart(JSON.parse(savedCart));
      }, 0);
    }
  }, []);

  const total = cart.reduce((sum, item) => sum + item.price, 0);

  const removeFromCart = (indexToRemove: number) => {
    const newCart = [...cart];
    newCart.splice(indexToRemove, 1);
    setCart(newCart);
    localStorage.setItem('autoCart', JSON.stringify(newCart));
    toast.success("Produs eliminat din coș!");
  };

  // Funcție pentru formatarea automată a numărului de card (Adaugă spațiu la 4 cifre)
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const onlyNums = e.target.value.replace(/\D/g, ''); 
    const formatted = onlyNums.replace(/(\d{4})/g, '$1 ').trim(); 
    setFormData({ ...formData, cardNumber: formatted });
  };

  // Funcție pentru formatarea automată a datei de expirare (Adaugă slash)
  const handleCardExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const onlyNums = e.target.value.replace(/\D/g, ''); 
    let formatted = onlyNums;
    if (onlyNums.length >= 3) {
      formatted = `${onlyNums.slice(0, 2)}/${onlyNums.slice(2, 4)}`;
    }
    setFormData({ ...formData, cardExpiry: formatted });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return toast.error("Coșul este gol!");
    
    setLoading(true);

    try {
      // 1. Inserăm comanda și o legăm de user_id (dacă este logat)
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          customer_name: formData.name,
          customer_email: formData.email,
          shipping_address: formData.address,
          total_amount: total,
          status: 'În procesare',
          user_id: user?.id || null // Salvăm ID-ul clientului logat
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // 2. Inserăm produsele și actualizăm stocul
      for (const item of cart) {
        await supabase.from('order_items').insert({
          order_id: order.id,
          product_id: item.id,
          price_at_time: item.price,
          quantity: 1
        });

        const { data: currentProduct } = await supabase.from('products').select('stock').eq('id', item.id).single();
        if (currentProduct) {
          await supabase.from('products').update({ stock: currentProduct.stock - 1 }).eq('id', item.id);
        }
      }

      toast.success("Comanda a fost plasată cu succes!");
      localStorage.removeItem('autoCart');
      
      setTimeout(() => router.push('/'), 2000);

    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Eroare necunoscută";
      toast.error("Eroare la procesarea comenzii: " + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen p-10 bg-gray-50 text-gray-900">
      <Toaster />
      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10">
        
        <div className="bg-white p-8 rounded-xl shadow-sm border">
          <h2 className="text-2xl font-bold mb-6">Date de livrare și plată</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div>
              <label className="block text-sm font-medium text-gray-700">Nume Complet</label>
              <input 
                required
                type="text" 
                className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input 
                required
                type="email" 
                className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Adresă Completă</label>
              <textarea 
                required
                className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                value={formData.address}
                onChange={(e) => setFormData({...formData, address: e.target.value})}
              />
            </div>
            
            <div className="pt-6 mt-6 border-t border-gray-200">
              <h3 className="text-lg font-bold mb-4 text-gray-800">Date Card (Simulare)</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Nume pe card</label>
                  <input 
                    required
                    type="text" 
                    placeholder="ex: ION POPESCU"
                    className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 uppercase"
                    value={formData.cardName}
                    onChange={(e) => setFormData({...formData, cardName: e.target.value})}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Număr card</label>
                  <input 
                    required
                    type="text" 
                    maxLength={19}
                    placeholder="XXXX XXXX XXXX XXXX"
                    className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 tracking-widest"
                    value={formData.cardNumber}
                    onChange={handleCardNumberChange} 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Data expirării</label>
                    <input 
                      required
                      type="text" 
                      maxLength={5}
                      placeholder="LL/AA"
                      className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 text-center"
                      value={formData.cardExpiry}
                      onChange={handleCardExpiryChange} 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">CVV</label>
                    <input 
                      required
                      type="password" 
                      maxLength={3}
                      placeholder="***"
                      className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 text-center tracking-widest"
                      value={formData.cardCvc}
                      onChange={(e) => setFormData({...formData, cardCvc: e.target.value.replace(/\D/g, '')})} 
                    />
                  </div>
                </div>
              </div>
            </div>

            <button 
              disabled={loading || cart.length === 0}
              type="submit"
              className="w-full mt-6 bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700 transition disabled:bg-gray-400"
            >
              {loading ? "Se procesează..." : `Plătește ${total} RON`}
            </button>
          </form>
        </div>

        <div className="bg-gray-100 p-8 rounded-xl border border-dashed border-gray-300 h-fit">
          <h2 className="text-2xl font-bold mb-6">Rezumat Coș</h2>
          <div className="space-y-4">
            {cart.map((item, index) => (
              <div key={index} className="flex justify-between items-center bg-white p-3 rounded-lg shadow-sm">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image_url} alt={item.name} className="w-10 h-10 rounded object-cover" />
                  <span className="font-medium text-sm text-gray-900">{item.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-gray-900">{item.price} RON</span>
                  <button 
                    type="button" 
                    onClick={() => removeFromCart(index)} 
                    className="text-red-500 hover:text-red-700 font-bold text-xl px-2"
                    title="Șterge produs"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}

            {cart.length === 0 && <p className="text-gray-500">Coșul tău este gol.</p>}

            <div className="pt-6 border-t border-gray-300 flex justify-between items-center">
              <span className="text-xl font-bold text-gray-900">Total de plată:</span>
              <span className="text-3xl font-extrabold text-blue-600">{total} RON</span>
            </div>
          </div>
          
          <button 
            onClick={() => router.push('/')}
            className="mt-8 text-blue-600 font-medium hover:underline flex items-center gap-2"
          >
            ← Înapoi la cumpărături
          </button>
        </div>

      </div>
    </main>
  );
}