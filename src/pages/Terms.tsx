import { ArrowLeft, Heart, Music, DollarSign, Shield, Users, Headphones } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Terms() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen pb-32 bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-4 px-4 py-4">
          <button onClick={() => navigate(-1)} className="icon-button">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-semibold">How VibeStream Works</h1>
        </div>
      </header>

      <div className="px-6 py-6 space-y-8 max-w-2xl mx-auto">
        {/* Hero */}
        <section className="text-center py-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-extrabold text-foreground mb-2">Music Should Be Free to Enjoy.</h2>
          <h3 className="text-lg font-bold text-foreground mb-2">Artists Should Be Paid Fairly.</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We built VibeStream because we don't want people to struggle. 
            This is how it works — simple, honest, no tricks.
          </p>
          <p className="text-xs text-muted-foreground mt-2">Last updated: March 2026</p>
        </section>

        {/* For Listeners */}
        <section className="rounded-2xl bg-card border border-border p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Headphones className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground">For Listeners</h2>
          </div>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold mt-0.5">✓</span>
              <span><strong className="text-foreground">Listen for free.</strong> All music on VibeStream is free to enjoy. No subscription needed.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold mt-0.5">✓</span>
              <span><strong className="text-foreground">Earn while you listen.</strong> Every song you stream earns you micro-rewards in dollars. It's real money.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold mt-0.5">✓</span>
              <span><strong className="text-foreground">Cash out anytime.</strong> Withdraw to your bank via Paystack. Minimum $1.00. Converted to your local currency automatically.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold mt-0.5">✓</span>
              <span><strong className="text-foreground">No hidden fees.</strong> What you earn is what you get. Period.</span>
            </li>
          </ul>
        </section>

        {/* For Artists */}
        <section className="rounded-2xl bg-card border border-border p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Music className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground">For Artists</h2>
          </div>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold mt-0.5">✓</span>
              <span><strong className="text-foreground">Upload your music.</strong> MP3 or WAV. Add your title, album art, and details. It goes live instantly.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold mt-0.5">✓</span>
              <span><strong className="text-foreground">Get streamed, get paid.</strong> Every time someone plays your song, you earn. Real dollars.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold mt-0.5">✓</span>
              <span><strong className="text-foreground">90% goes to you.</strong> We only keep 10% to keep the platform running. That's it.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold mt-0.5">✓</span>
              <span><strong className="text-foreground">See your stats.</strong> Track streams, earnings, and fan growth in your Artist Portal.</span>
            </li>
          </ul>
        </section>

        {/* How Earnings Work */}
        <section className="rounded-2xl bg-card border border-border p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground">How Earnings Work</h2>
          </div>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p><strong className="text-foreground">Listener earnings:</strong> You earn a small amount (micro-cents) for every song you fully listen to. The more you listen, the more you earn.</p>
            <p><strong className="text-foreground">Artist earnings:</strong> You earn per stream. Rates depend on the platform's revenue pool, shared fairly among all artists based on streams.</p>
            <p><strong className="text-foreground">Withdrawals:</strong> Cash out anytime via Paystack. Minimum withdrawal is $1.00 USD. Funds are automatically converted to your local currency (NGN, GHS, KES, ZAR, etc).</p>
            <p><strong className="text-foreground">Platform fee:</strong> 10% of artist earnings go to VibeStream to pay for servers, licensing, and development. That's the only fee.</p>
          </div>
        </section>

        {/* Your Privacy */}
        <section className="rounded-2xl bg-card border border-border p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Your Privacy</h2>
          </div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• We collect listening data to recommend better music for you.</li>
            <li>• We <strong className="text-foreground">never sell your data</strong> to anyone.</li>
            <li>• Your earnings and wallet info are private and encrypted.</li>
            <li>• You can delete your account and all data anytime from Settings.</li>
          </ul>
        </section>

        {/* Content & Rights */}
        <section className="rounded-2xl bg-card border border-border p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Content & Rights</h2>
          </div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• All music on VibeStream is either Creative Commons licensed (Jamendo) or uploaded by artists who own the rights.</li>
            <li>• If you upload music, you confirm it's yours. Don't upload other people's songs.</li>
            <li>• We remove content that violates copyright. No exceptions.</li>
            <li>• Playlists and preferences are yours. We just use them to make your experience better.</li>
          </ul>
        </section>

        {/* The Simple Rules */}
        <section className="rounded-2xl bg-card border border-border p-5">
          <h2 className="text-lg font-bold text-foreground mb-3">The Simple Rules</h2>
          <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
            <li>Be kind. Don't spam, harass, or abuse other users.</li>
            <li>Don't cheat the earnings system. We detect bots and fake streams.</li>
            <li>Don't upload music you don't own.</li>
            <li>Keep your account secure. Don't share your password.</li>
            <li>If you break these rules, we may suspend your account.</li>
          </ol>
        </section>

        {/* Footer */}
        <section className="text-center py-4">
          <p className="text-xs text-muted-foreground">
            That's it. No 50-page legal document. Just simple, fair rules.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Questions? Use the feedback feature in the app or email us.
          </p>
          <p className="text-xs text-primary font-semibold mt-3">
            VibeStream — Music for everyone. Money for everyone. ❤️
          </p>
        </section>
      </div>
    </div>
  );
}
