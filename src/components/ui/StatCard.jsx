import React from 'react';
import clsx from 'clsx';

export default function StatCard({ label, value, icon: Icon, color = 'emerald', sub }) {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
    gold:    'bg-gold-50 text-gold-600 dark:bg-yellow-900/30 dark:text-yellow-400',
    blue:    'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    red:     'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400',
    purple:  'bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  };
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-5 flex items-center gap-4 transition-colors duration-200">
      {Icon && (
        <div className={clsx('p-3 rounded-xl flex-shrink-0', colors[color])}>
          <Icon size={22} />
        </div>
      )}
      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 leading-tight">{value}</p>
        {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
