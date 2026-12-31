import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';

const variants = {
  primary: 'bg-accent text-base hover:brightness-110',
  secondary: 'bg-card text-ink hover:bg-white/15',
  ghost: 'border border-white/20 text-ink hover:border-white/60',
};

type Variant = { variant?: keyof typeof variants };

const classes = (variant: keyof typeof variants, extra: string) =>
  `inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold transition disabled:opacity-60 ${variants[variant]} ${extra}`;

export function ButtonLink({ variant = 'primary', className = '', ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & Variant) {
  return <a className={classes(variant, className)} {...props} />;
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & Variant) {
  return <button type="button" className={classes(variant, `cursor-pointer ${className}`)} {...props} />;
}
