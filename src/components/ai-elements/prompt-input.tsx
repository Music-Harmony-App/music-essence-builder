import { forwardRef, type FormHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Loader2, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export function PromptInput({ className, ...props }: FormHTMLAttributes<HTMLFormElement>) {
  return <form className={cn('rounded-2xl border border-border bg-secondary/60', className)} {...props} />;
}

export const PromptInputTextarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea ref={ref} rows={1} className={cn('min-h-12 w-full resize-none bg-transparent px-4 pt-3 text-sm outline-none placeholder:text-muted-foreground', className)} {...props} />
));
PromptInputTextarea.displayName = 'PromptInputTextarea';

export function PromptInputFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-center justify-end px-2 pb-2', className)} {...props} />;
}

export function PromptInputSubmit({ loading, className, ...props }: React.ComponentProps<typeof Button> & { loading?: boolean }) {
  return <Button type="submit" size="icon" className={cn('h-9 w-9 rounded-full', className)} {...props}>{loading ? <Loader2 className="animate-spin" /> : <Send />}</Button>;
}