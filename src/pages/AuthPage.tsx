import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Music2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export default function AuthPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    if (isSignUp) {
      const { error } = await signUp(email, password);
      if (error) toast.error(error.message);
      else toast.success('Check your email to confirm your account!');
    } else {
      const { error } = await signIn(email, password);
      if (error) toast.error(error.message);
      else { toast.success('Welcome back!'); navigate('/'); }
    }
    setIsLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      toast.error(error.message);
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm flex flex-col items-center animate-fade-in">
        {/* Logo */}
        <div
          className="w-20 h-20 rounded-3xl bg-primary flex items-center justify-center mb-8"
          style={{ boxShadow: '0 8px 24px hsla(351, 100%, 59%, 0.3)' }}
        >
          <Music2 className="w-10 h-10 text-primary-foreground" />
        </div>

        <h1 className="text-2xl font-extrabold text-foreground text-center leading-tight mb-2 tracking-tight">
          Find the best music from around the world
        </h1>
        <p className="text-sm text-muted-foreground text-center mb-10">
          Stream over 75 million songs, ad-free.
        </p>

        {!showEmailForm ? (
          <div className="w-full space-y-3">
            <button className="w-full flex items-center justify-center gap-3 h-13 py-3.5 rounded-2xl border border-border bg-card text-foreground font-semibold text-sm hover:bg-muted transition-all active:scale-[0.98]"
              style={{ boxShadow: 'var(--shadow-xs)' }}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
              </svg>
              Sign in with Apple
            </button>

            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading}
              className="w-full h-13 rounded-2xl border-border bg-card text-foreground font-semibold"
            >
              {isGoogleLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : (
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
              )}
              {isGoogleLoading ? 'Connecting…' : 'Continue with Google'}
            </Button>

            <div className="flex items-center gap-4 py-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground font-medium">or</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <button
              onClick={() => { setIsSignUp(true); setShowEmailForm(true); }}
              className="w-full h-13 py-3.5 rounded-2xl bg-primary text-primary-foreground font-bold text-sm transition-all active:scale-[0.98] hover:opacity-90"
              style={{ boxShadow: '0 6px 20px hsla(351, 100%, 59%, 0.35)' }}
            >
              Sign Up
            </button>

            <p className="text-center text-sm text-muted-foreground pt-3">
              Already have an account?{' '}
              <button onClick={() => { setIsSignUp(false); setShowEmailForm(true); }} className="text-primary font-bold hover:underline">
                Login
              </button>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="w-full space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold">Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-13 rounded-2xl px-5 bg-muted/50 border-border" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-semibold">Password</Label>
              <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="h-13 rounded-2xl px-5 bg-muted/50 border-border" />
            </div>
            <Button type="submit" className="w-full h-13 rounded-2xl bg-primary hover:bg-primary/90 font-bold" style={{ boxShadow: '0 6px 20px hsla(351, 100%, 59%, 0.35)' }} disabled={isLoading}>
              {isLoading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              {isSignUp ? 'Create Account' : 'Sign In'}
            </Button>
            <button type="button" onClick={() => setShowEmailForm(false)} className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors pt-1">
              Back
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
