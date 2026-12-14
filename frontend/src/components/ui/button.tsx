import type { ButtonHTMLAttributes } from 'react';
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' };
export function Button({ variant = 'primary', className = '', ...props }: Props) {
  const base = 'rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50';
  const style = variant === 'primary' ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50';
  return <button className={`${base} ${style} ${className}`} {...props} />;
}
