import React from 'react';
import clsx from 'clsx';

const variants = {
  emerald: 'bg-emerald-100 text-emerald-800',
  gold:    'bg-gold-100 text-gold-800',
  red:     'bg-red-100 text-red-800',
  yellow:  'bg-yellow-100 text-yellow-800',
  blue:    'bg-blue-100 text-blue-800',
  gray:    'bg-gray-100 text-gray-700',
};

export default function Badge({ children, variant = 'gray', className }) {
  return (
    <span className={clsx('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold', variants[variant], className)}>
      {children}
    </span>
  );
}
