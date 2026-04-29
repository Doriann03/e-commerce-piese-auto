'use client';

import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/navigation';
import { toast, Toaster } from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (isRegistering) {
      // LOGICA DE ÎNREGISTRARE
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) toast.error(error.message);
      else toast.success("Cont creat! Verifică email-ul pentru confirmare (sau loghează-te direct dacă e activat auto-confirm)");
    } else {
      // LOGICA DE LOGIN
      const { error } = await supabase.auth.signInWithPassword({
        email:email.trim(),
        password,
      });
      if (error) toast.error("Email sau parolă incorectă");
      else {
        toast.success("Te-ai logat cu succes!");
        router.push('/');
        router.refresh();
      }
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
      <Toaster />
      <div className="bg-white p-8 rounded-2xl shadow-xl border w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">
          {isRegistering ? 'Creare Cont' : 'Autentificare'}
        </h1>

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input 
              type="email" required
              className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Parolă</label>
            <input 
              type="password" required
              className="w-full mt-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button 
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition disabled:bg-gray-400"
          >
            {loading ? 'Se procesează...' : (isRegistering ? 'Înregistrează-te' : 'Loghează-te')}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-600 text-sm">
          {isRegistering ? 'Ai deja cont?' : 'Nu ai cont?'} 
          <button 
            onClick={() => setIsRegistering(!isRegistering)}
            className="text-blue-600 font-bold ml-1 hover:underline"
          >
            {isRegistering ? 'Loghează-te' : 'Creează unul acum'}
          </button>
        </p>

        <button onClick={() => router.push('/')} className="w-full mt-4 text-gray-400 text-xs hover:text-gray-600">
          ← Înapoi la magazin
        </button>
      </div>
    </main>
  );
}