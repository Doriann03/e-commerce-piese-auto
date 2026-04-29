'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Toaster, toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  stock: number;
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Toate');
  const [cart, setCart] = useState<Product[]>([]);
  
  // Starea pentru utilizatorul logat
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [user, setUser] = useState<any>(null); 
  
  const router = useRouter();

  useEffect(() => {
    // Verificăm dacă există utilizator logat la deschiderea paginii
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
    };
    getUser();

    // Încărcăm coșul asincron
    const savedCart = localStorage.getItem('autoCart');
    if (savedCart) {
      setTimeout(() => {
        setCart(JSON.parse(savedCart));
      }, 0);
    }
  }, []);

  // Salvăm coșul ori de câte ori se modifică
  useEffect(() => {
    localStorage.setItem('autoCart', JSON.stringify(cart));
  }, [cart]);

  // Încărcăm produsele
  useEffect(() => {
    async function fetchProducts() {
      const { data, error } = await supabase.from('products').select('*');
      if (error) console.error('Eroare la încărcare:', error);
      else setProducts(data || []);
      setLoading(false);
    }
    fetchProducts();
  }, []);

  // Funcția de delogare
  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    toast.success("Te-ai delogat cu succes!");
    router.refresh(); // Forțăm un refresh pentru a actualiza starea paginii
  };

  const addToCart = (product: Product) => {
    setCart((prevCart) => [...prevCart, product]);
    toast.success(`${product.name} a fost adăugat în coș!`, {
      style: { background: '#333', color: '#fff' },
    });
  };

  if (loading) return <div className="p-10 text-center text-xl text-gray-900">Se încarcă piesele auto...</div>;

  const categories = ['Toate', ...Array.from(new Set(products.map(p => p.category)))];

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Toate' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <main className="min-h-screen p-10 bg-gray-50 relative pb-32">
      <Toaster position="bottom-right" />

      {/* HEADER CU SISTEM DE LOGIN/LOGOUT */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-10 max-w-7xl mx-auto border-b border-gray-200 pb-6 gap-4">
        <h1 className="text-4xl font-bold text-gray-800 italic">AutoPart <span className="text-blue-600">Expert</span> 🚗</h1>
        
        <div className="flex items-center gap-6">
          {user ? (
            <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-lg shadow-sm border">
              <span className="text-sm font-medium text-gray-600">Salut, {user.email}</span>
              <button 
                onClick={handleLogout} 
                className="text-red-500 text-sm font-bold hover:text-red-700 transition"
              >
                Logout
              </button>
            </div>
          ) : (
            <button 
              onClick={() => router.push('/login')} 
              className="text-blue-600 font-bold hover:underline transition"
            >
              Autentificare / Cont nou
            </button>
          )}

          <button 
            onClick={() => router.push('/checkout')}
            className="bg-gray-900 text-white px-6 py-3 rounded-lg font-bold hover:bg-gray-800 transition flex items-center gap-2 shadow-md"
          >
            🛒 Coș ({cart.length})
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mb-10 flex flex-col sm:flex-row gap-4">
        <input 
          type="text" 
          placeholder="Caută o piesă (ex: filtru, ulei)..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
        />
        <select 
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="p-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
        >
          {categories.map(category => (
            <option key={category} value={category} className="text-gray-900">{category}</option>
          ))}
        </select>
      </div>

      {filteredProducts.length === 0 ? (
        <p className="text-center text-gray-500 text-xl">Nu am găsit nicio piesă.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
          {filteredProducts.map((product) => (
            <div key={product.id} className="bg-white p-4 rounded-xl shadow-sm border hover:shadow-md transition flex flex-col justify-between">
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={product.image_url} alt={product.name} className="w-full h-48 object-cover rounded-md mb-4" />
                <div className="flex justify-between items-start">
                  <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">{product.category}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${product.stock > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {product.stock > 0 ? `În stoc: ${product.stock}` : 'Epuizat'}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-gray-900 mt-1">{product.name}</h2>
                <p className="text-gray-500 text-sm mt-2 line-clamp-2">{product.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-2xl font-bold text-gray-900">{product.price} RON</span>
                <button 
                  disabled={product.stock <= 0}
                  onClick={() => addToCart(product)} 
                  className={`px-4 py-2 rounded-lg transition font-medium ${
                    product.stock > 0 ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {product.stock > 0 ? 'Adaugă' : 'Fără stoc'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <footer className="absolute bottom-0 left-0 w-full p-8 border-t bg-white flex justify-center mt-10">
        <button 
          onClick={() => router.push('/admin')}
          className="text-gray-400 hover:text-blue-600 text-sm transition font-medium flex items-center gap-2"
        >
          🔐 Acces Panou Vânzător
        </button>
      </footer>
    </main>
  );
}