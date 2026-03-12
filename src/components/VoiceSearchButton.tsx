import { useState, useCallback, useRef, useEffect } from 'react';
import { Mic, MicOff, X } from 'lucide-react';
import { hapticPress, hapticSuccess } from '@/utils/haptics';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface VoiceSearchButtonProps {
  onResult: (transcript: string) => void;
  className?: string;
}

export function VoiceSearchButton({ onResult, className }: VoiceSearchButtonProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice search is not supported in your browser');
      return;
    }

    hapticPress();
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsListening(true);
      setTranscript('');
    };

    recognition.onresult = (event: any) => {
      const current = event.results[event.results.length - 1];
      const text = current[0].transcript;
      setTranscript(text);
      if (current.isFinal) {
        hapticSuccess();
        onResult(text);
        setIsListening(false);
      }
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error:', event.error);
      if (event.error !== 'aborted') {
        toast.error('Voice search failed. Try again.');
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [onResult]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  }, []);

  if (isListening) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={stopListening}>
        <div className="text-center" onClick={(e) => e.stopPropagation()}>
          <div className="relative mb-6">
            <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center mx-auto animate-pulse">
              <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center">
                <Mic className="w-8 h-8 text-primary-foreground" />
              </div>
            </div>
            <div className="absolute inset-0 w-24 h-24 rounded-full mx-auto border-2 border-primary/40 animate-ping" />
          </div>
          <p className="text-primary-foreground text-lg font-bold mb-1">Listening...</p>
          {transcript && (
            <p className="text-primary-foreground/70 text-sm max-w-[200px] mx-auto">"{transcript}"</p>
          )}
          <button
            onClick={stopListening}
            className="mt-6 p-3 rounded-full bg-primary-foreground/10 hover:bg-primary-foreground/20 transition-colors"
          >
            <X className="w-6 h-6 text-primary-foreground" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={startListening}
      className={cn("p-2 rounded-full hover:bg-muted transition-colors", className)}
      title="Voice search"
    >
      <Mic className="w-4 h-4 text-muted-foreground" />
    </button>
  );
}
