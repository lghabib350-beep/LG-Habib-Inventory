import React, { useState } from 'react';
import { useShop } from '../../context/ShopContext';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  title?: string;
  subtitle?: string;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = 'Enter Admin PIN',
  subtitle = 'Enter your 4-digit security PIN to access confidential cost prices, wholesale margins, and management settings. (Default: 1234)',
}) => {
  const { loginAdmin } = useShop();
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin) {
      setError('PIN code is required');
      return;
    }
    const success = loginAdmin(pin);
    if (success) {
      setError('');
      setPin('');
      if (onSuccess) onSuccess();
      onClose();
    } else {
      setError('Incorrect PIN code! Please try again.');
    }
  };

  const handleDigitClick = (digit: string) => {
    if (pin.length < 6) {
      setPin(prev => prev + digit);
      setError('');
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 shadow-inner">
          <ShieldCheck className="w-7 h-7" />
        </div>

        <h3 className="text-xl font-bold text-slate-100 mb-1">{title}</h3>
        <p className="text-xs text-slate-400 mb-6 leading-relaxed">{subtitle}</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <div className="flex items-center justify-center gap-3 my-4">
              {[0, 1, 2, 3].map((idx) => {
                const filled = pin.length > idx;
                return (
                  <div
                    key={idx}
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center text-xl font-bold font-mono transition-all ${
                      filled
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400 shadow-md shadow-emerald-950'
                        : 'border-slate-800 bg-slate-950 text-slate-600'
                    }`}
                  >
                    {filled ? (showPin ? pin[idx] : '●') : ''}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-2 mb-4">
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPin ? 'Hide PIN' : 'Reveal PIN'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 py-2 px-3 rounded-xl animate-shake">
              {error}
            </div>
          )}

          {/* Quick numpad for touchscreen/shop counter usage */}
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleDigitClick(num)}
                className="py-3 bg-slate-800/80 hover:bg-slate-700 active:bg-emerald-600 rounded-xl text-lg font-semibold text-slate-100 transition-colors font-mono cursor-pointer"
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPin('')}
              className="py-3 bg-slate-800/40 hover:bg-slate-800 text-xs font-semibold text-slate-400 rounded-xl transition-colors cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleDigitClick('0')}
              className="py-3 bg-slate-800/80 hover:bg-slate-700 active:bg-emerald-600 rounded-xl text-lg font-semibold text-slate-100 transition-colors font-mono cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="py-3 bg-slate-800/40 hover:bg-slate-800 text-slate-300 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
            >
              ⌫
            </button>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pin.length < 4}
              className="flex-1 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-lg shadow-emerald-950 transition-all active:scale-95 cursor-pointer"
            >
              Unlock Admin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
