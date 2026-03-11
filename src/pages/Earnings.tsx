import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Wallet, TrendingUp, ArrowDownToLine, DollarSign, Headphones, Music, Upload, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function Earnings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [wallet, setWallet] = useState<{ balance_cents: number; currency: string } | null>(null);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [showWithdrawForm, setShowWithdrawForm] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadEarningsData();
  }, [user]);

  const loadEarningsData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Get or create wallet
      let { data: w } = await supabase.from('user_wallets').select('*').eq('user_id', user.id).maybeSingle();
      if (!w) {
        await supabase.from('user_wallets').insert({ user_id: user.id });
        w = { balance_cents: 0, currency: 'USD', user_id: user.id, updated_at: new Date().toISOString() };
      }
      setWallet(w);

      const { data: el } = await supabase.from('earnings_log').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
      setEarnings(el || []);

      const { data: wr } = await supabase.from('withdrawal_requests').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      setWithdrawals(wr || []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleWithdraw = async () => {
    if (!user || !wallet) return;
    const cents = Math.round(parseFloat(withdrawAmount) * 100);
    if (isNaN(cents) || cents < 100) { toast.error('Minimum withdrawal is $1.00'); return; }
    if (cents > wallet.balance_cents) { toast.error('Insufficient balance'); return; }
    if (!bankName.trim() || !accountNumber.trim()) { toast.error('Bank details required'); return; }

    const { error } = await supabase.from('withdrawal_requests').insert({
      user_id: user.id,
      amount_cents: cents,
      bank_name: bankName,
      account_number: accountNumber,
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Withdrawal request submitted! We\'ll process it within 24 hours.');
    setShowWithdrawForm(false);
    setWithdrawAmount('');
    setBankName('');
    setAccountNumber('');
    loadEarningsData();
  };

  const balanceDollars = wallet ? (wallet.balance_cents / 100).toFixed(2) : '0.00';
  const totalEarned = earnings.reduce((sum, e) => sum + e.amount_cents, 0);

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center">
          <DollarSign className="w-12 h-12 text-primary mx-auto mb-3" />
          <h2 className="text-lg font-bold text-foreground mb-2">Sign in to view earnings</h2>
          <Button onClick={() => navigate('/auth')} className="rounded-full">Sign In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-4 px-4 py-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Earnings</h1>
          <button onClick={loadEarningsData} className="ml-auto p-2 rounded-full hover:bg-muted">
            <RefreshCw className={cn("w-4 h-4 text-muted-foreground", loading && "animate-spin")} />
          </button>
        </div>
      </header>

      <div className="px-5 py-6 space-y-5">
        {/* Wallet Card */}
        <div className="rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-background border border-primary/20 p-5">
          <div className="flex items-center gap-2 mb-1">
            <Wallet className="w-5 h-5 text-primary" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Your Balance</span>
          </div>
          <p className="text-4xl font-extrabold text-foreground mt-2">${balanceDollars}</p>
          <p className="text-xs text-muted-foreground mt-1">USD • Converted to local currency on withdrawal</p>
          <div className="flex gap-2 mt-4">
            <Button
              onClick={() => setShowWithdrawForm(!showWithdrawForm)}
              className="rounded-full gap-2 flex-1"
              disabled={!wallet || wallet.balance_cents < 100}
            >
              <ArrowDownToLine className="w-4 h-4" /> Withdraw
            </Button>
            <Button variant="outline" className="rounded-full gap-2" onClick={() => navigate('/artist-portal')}>
              <Upload className="w-4 h-4" /> Upload Music
            </Button>
          </div>
        </div>

        {/* Withdraw Form */}
        {showWithdrawForm && (
          <div className="rounded-2xl bg-card border border-border p-5 space-y-3">
            <h3 className="text-sm font-bold text-foreground">Withdraw to Bank</h3>
            <Input placeholder="Amount in USD (min $1.00)" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} type="number" step="0.01" min="1" className="rounded-xl" />
            <Input placeholder="Bank Name" value={bankName} onChange={e => setBankName(e.target.value)} className="rounded-xl" />
            <Input placeholder="Account Number" value={accountNumber} onChange={e => setAccountNumber(e.target.value)} className="rounded-xl" />
            <p className="text-[10px] text-muted-foreground">Processed via Paystack within 24 hours. Converted to your local currency.</p>
            <Button onClick={handleWithdraw} className="w-full rounded-xl">Submit Withdrawal</Button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-card border border-border p-4">
            <TrendingUp className="w-5 h-5 text-green-500 mb-2" />
            <p className="text-xl font-extrabold text-foreground">${(totalEarned / 100).toFixed(2)}</p>
            <p className="text-xs text-muted-foreground">Total Earned</p>
          </div>
          <div className="rounded-2xl bg-card border border-border p-4">
            <Headphones className="w-5 h-5 text-blue-500 mb-2" />
            <p className="text-xl font-extrabold text-foreground">{earnings.filter(e => e.type === 'listen').length}</p>
            <p className="text-xs text-muted-foreground">Songs Streamed</p>
          </div>
        </div>

        {/* How it works */}
        <div className="rounded-2xl bg-card border border-border p-4">
          <h3 className="text-sm font-bold text-foreground mb-2">💡 How You Earn</h3>
          <ul className="text-xs text-muted-foreground space-y-1.5">
            <li>🎧 <strong>Listen to music</strong> — earn micro-rewards per stream</li>
            <li>🎵 <strong>Upload your music</strong> — earn when others stream it</li>
            <li>💸 <strong>Cash out</strong> — withdraw to your bank anytime (min $1.00)</li>
          </ul>
        </div>

        {/* Recent Earnings */}
        <div>
          <h3 className="text-sm font-bold text-foreground mb-3">Recent Earnings</h3>
          {earnings.length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No earnings yet. Start listening!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {earnings.slice(0, 20).map(e => (
                <div key={e.id} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
                  {e.type === 'listen' ? <Headphones className="w-4 h-4 text-blue-500" /> : <Music className="w-4 h-4 text-green-500" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground capitalize">{e.type} reward</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(e.created_at).toLocaleString()}</p>
                  </div>
                  <span className="text-xs font-bold text-green-500">+${(e.amount_cents / 100).toFixed(4)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Withdrawal History */}
        {withdrawals.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-foreground mb-3">Withdrawal History</h3>
            <div className="space-y-2">
              {withdrawals.map(w => (
                <div key={w.id} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
                  <ArrowDownToLine className="w-4 h-4 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground">${(w.amount_cents / 100).toFixed(2)} to {w.bank_name}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(w.created_at).toLocaleString()}</p>
                  </div>
                  <span className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full",
                    w.status === 'completed' ? "bg-green-500/10 text-green-500" :
                    w.status === 'failed' ? "bg-destructive/10 text-destructive" :
                    "bg-yellow-500/10 text-yellow-500"
                  )}>
                    {w.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
