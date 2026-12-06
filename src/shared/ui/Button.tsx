import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/shared/ui/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-terracotta text-paper border border-terracotta hover:bg-terracotta-hover active:translate-y-px',
  secondary:
    'bg-surface text-ink border border-hairline-strong hover:bg-hairline/55 active:translate-y-px',
  outline:
    'bg-transparent text-ink border border-hairline-strong hover:border-ink/45 hover:bg-surface/60',
  ghost: 'bg-transparent text-muted border border-transparent hover:text-ink hover:bg-surface/70',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs tracking-wide',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-sm font-medium transition-colors duration-100 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:active:translate-y-0',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  );
}
