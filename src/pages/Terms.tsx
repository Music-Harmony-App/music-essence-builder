import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Terms() {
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
          <h1 className="text-lg font-semibold">Terms of Service</h1>
        </div>
      </header>

      <div className="px-6 py-6 space-y-6 max-w-2xl mx-auto">
        <section>
          <p className="text-sm text-muted-foreground mb-6">
            Last updated: February 2026
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">1. Acceptance of Terms</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            By accessing and using VibeStream, you accept and agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our service.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">2. Description of Service</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            VibeStream is a music streaming platform that allows users to discover, listen to, and organize music. Our service includes features such as playlist creation, music recommendations powered by AI, and social sharing capabilities.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">3. User Accounts</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            To access certain features, you must create an account. You are responsible for:
          </p>
          <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">
            <li>Maintaining the confidentiality of your account credentials</li>
            <li>All activities that occur under your account</li>
            <li>Notifying us immediately of any unauthorized use</li>
            <li>Providing accurate and complete registration information</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">4. Content and Intellectual Property</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            All music content available on VibeStream is provided through licensed sources. You may not download, copy, reproduce, or distribute any content without explicit permission. User-generated content such as playlists and preferences remain your property, but you grant us a license to use this data to improve our services.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">5. Acceptable Use</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            You agree not to:
          </p>
          <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">
            <li>Use the service for any illegal purpose</li>
            <li>Attempt to bypass any security measures</li>
            <li>Share your account with others</li>
            <li>Upload malicious content or spam</li>
            <li>Interfere with the proper functioning of the service</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">6. AI Features</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            VibeStream uses artificial intelligence to provide music recommendations and chat functionality. AI-generated responses are for informational purposes only. We do not guarantee the accuracy of AI recommendations or responses.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">7. Termination</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We reserve the right to terminate or suspend your account at any time for violations of these terms or for any other reason at our discretion. You may also delete your account at any time through the settings page.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">8. Disclaimers</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            VibeStream is provided "as is" without warranties of any kind. We do not guarantee uninterrupted service or error-free operation. We are not responsible for any damages arising from your use of the service.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">9. Changes to Terms</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We may update these terms from time to time. We will notify users of significant changes through the app or via email. Continued use of the service after changes constitutes acceptance of the new terms.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-3">10. Contact</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            For questions about these Terms of Service, please contact us through the app's feedback feature or visit our support page.
          </p>
        </section>
      </div>
    </div>
  );
}
