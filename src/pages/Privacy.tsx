import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Privacy() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen pb-32 bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-4 px-4 py-4">
          <button 
            onClick={() => navigate(-1)}
            className="icon-button"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-semibold">Privacy Policy</h1>
        </div>
      </header>

      <div className="px-6 py-6 space-y-6 max-w-2xl mx-auto">
        <section>
          <p className="text-sm text-muted-foreground mb-6">
            Last updated: February 2026
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            At VibeStream, we take your privacy seriously. This policy explains how we collect, use, and protect your personal information.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">1. Information We Collect</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            We collect the following types of information:
          </p>
          <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">
            <li><strong>Account Information:</strong> Email address, username, and profile picture</li>
            <li><strong>Usage Data:</strong> Listening history, liked songs, playlists, and search queries</li>
            <li><strong>Device Information:</strong> Device type, operating system, and browser</li>
            <li><strong>Location Data:</strong> General location for content recommendations (not precise location)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">2. How We Use Your Information</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            We use your information to:
          </p>
          <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">
            <li>Provide and improve our music streaming services</li>
            <li>Personalize your music recommendations</li>
            <li>Power AI features for music discovery</li>
            <li>Send you updates about new features (with your consent)</li>
            <li>Analyze usage patterns to improve the app</li>
            <li>Ensure the security of your account</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">3. Data Storage and Security</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Your data is stored securely using industry-standard encryption. We use Supabase for our backend infrastructure, which provides enterprise-grade security. We regularly review our security practices to protect your information from unauthorized access.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">4. Data Sharing</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            We do not sell your personal information. We may share data with:
          </p>
          <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">
            <li><strong>Service Providers:</strong> Third parties that help us operate our service (e.g., cloud hosting)</li>
            <li><strong>AI Services:</strong> Anonymized data may be processed by AI providers to power recommendations</li>
            <li><strong>Legal Requirements:</strong> When required by law or to protect our rights</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">5. Your Rights</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            You have the right to:
          </p>
          <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">
            <li><strong>Access:</strong> Request a copy of your personal data</li>
            <li><strong>Correction:</strong> Update or correct your information</li>
            <li><strong>Deletion:</strong> Delete your account and associated data</li>
            <li><strong>Portability:</strong> Export your playlists and preferences</li>
            <li><strong>Opt-out:</strong> Disable personalized recommendations</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">6. Private Listening Mode</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            When Private Listening Mode is enabled in Settings, we will not save your listening history or use it for recommendations. This mode provides enhanced privacy while you listen.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">7. Cookies and Local Storage</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We use local storage to save your preferences, cached content for offline playback, and authentication tokens. You can clear this data at any time through the Settings page.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">8. Children's Privacy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            VibeStream is not intended for children under 13. We do not knowingly collect information from children under 13. If you believe we have collected such information, please contact us immediately.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">9. Changes to This Policy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We may update this privacy policy periodically. We will notify you of significant changes through the app. The "Last updated" date at the top indicates when the policy was last revised.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">10. Contact Us</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            If you have questions about this Privacy Policy or want to exercise your rights, please contact us through the app's support feature. We aim to respond to all privacy-related inquiries within 30 days.
          </p>
        </section>
      </div>
    </div>
  );
}
