import type { HTMLAttributes } from 'react';
import { Streamdown } from 'streamdown';
import { cn } from '@/lib/utils';

export function Message({ from, className, ...props }: HTMLAttributes<HTMLDivElement> & { from: 'user' | 'assistant' }) {
  return <div className={cn('flex w-full', from === 'user' ? 'justify-end' : 'justify-start', className)} {...props} />;
}

export function MessageContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('max-w-[88%] text-sm leading-relaxed', className)} {...props} />;
}

export function MessageResponse({ children, className }: { children: string; className?: string }) {
  return <Streamdown className={cn('prose prose-sm max-w-none dark:prose-invert', className)}>{children}</Streamdown>;
}