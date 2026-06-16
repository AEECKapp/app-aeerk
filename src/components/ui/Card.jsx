import React from 'react';
import clsx from 'clsx';

export default function Card({ children, className, padding = true }) {
  return (
    <div className={clsx(
      'bg-white dark:bg-gray-800 rounded-2xl shadow-sm',
      'border border-gray-100 dark:border-gray-700',
      'animate-fade-in transition-colors duration-200',
      padding && 'p-5',
      className
    )}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-4">
      <div>
        <h3 className="font-bold text-gray-900 dark:text-gray-100 text-base">{title}</h3>
        {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="ml-3 flex-shrink-0">{action}</div>}
    </div>
  );
}
