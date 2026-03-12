import { useState } from 'react';
import { Bug, X, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { hapticPress, hapticSuccess } from '@/utils/haptics';
import { cn } from '@/lib/utils';

const BUG_CATEGORIES = ['Playback', 'Search', 'UI/Design', 'Account', 'Playlist', 'Other'];

export function BugReportButton() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Other');
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      toast.error('Please fill in title and description');
      return;
    }
    setSubmitting(true);
    try {
      // Store bug report as a flag with type 'bug_report'
      const { error } = await supabase.from('user_flags').insert({
        user_id: user?.id || '00000000-0000-0000-0000-000000000000',
        flag_type: 'bug_report',
        reason: JSON.stringify({ title, description, category, userAgent: navigator.userAgent, url: window.location.href, timestamp: new Date().toISOString() }),
        flagged_by: user?.id || null,
      });
      if (error) throw error;
      hapticSuccess();
      toast.success('Bug report submitted! Thank you.');
      setTitle('');
      setDescription('');
      setOpen(false);
    } catch (err: any) {
      toast.error('Failed to submit: ' + (err.message || 'Unknown error'));
    }
    setSubmitting(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => { hapticPress(); setOpen(true); }}
        className="fixed bottom-[150px] right-3 z-50 w-11 h-11 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-lg active:scale-95 transition-transform"
        title="Report a bug"
      >
        <Bug className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setOpen(false)}>
      <div
        className="w-full max-w-lg bg-background rounded-t-3xl p-5 pb-8 animate-slide-up safe-area-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bug className="w-5 h-5 text-destructive" />
            <h2 className="text-lg font-bold text-foreground">Report a Bug</h2>
          </div>
          <button onClick={() => setOpen(false)} className="p-2 rounded-full hover:bg-muted">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <Input
            placeholder="Bug title (e.g. 'Play button stuck')"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl"
          />

          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {BUG_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all",
                  category === cat
                    ? "bg-destructive text-destructive-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <textarea
            placeholder="Describe the bug in detail... What happened? What did you expect?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm min-h-[100px] resize-none focus:ring-2 focus:ring-ring focus:outline-none"
          />

          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full rounded-xl gap-2 h-11"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Submitting...' : 'Submit Bug Report'}
          </Button>
        </div>
      </div>
    </div>
  );
}
