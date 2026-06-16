import React from 'react';
import clsx from 'clsx';

export default function Input({ label, error, className, type = 'text', ...props }) {
  return (
    <div className="w-full">
      {label && <label className="label">{label}</label>}
      <input
        type={type}
        className={clsx(
          'w-full px-4 py-2.5 rounded-xl border text-sm transition-all',
          'bg-white dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400',
          'focus:outline-none focus:ring-2',
          error
            ? 'border-red-300 focus:ring-red-400 focus:border-red-400 dark:border-red-600'
            : 'border-gray-200 dark:border-gray-600 focus:ring-emerald-400 focus:border-emerald-400',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

export function FileInput({ label, error, className, onChange, accept, ...props }) {
  return (
    <div className="w-full">
      {label && <label className="label">{label}</label>}
      <label className={clsx(
        'flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-xl cursor-pointer transition-all',
        'hover:bg-emerald-50 dark:hover:bg-emerald-900/20',
        error
          ? 'border-red-300 dark:border-red-600'
          : 'border-gray-300 dark:border-gray-600 hover:border-emerald-400 dark:hover:border-emerald-500',
        className
      )}>
        <span className="text-xs text-gray-500 dark:text-gray-400 text-center px-4">
          Cliquez pour sélectionner un fichier<br />
          <span className="text-gray-400 dark:text-gray-500">(PDF, JPG, PNG — max 5 Mo)</span>
        </span>
        <input type="file" className="hidden" accept={accept} onChange={onChange} {...props} />
      </label>
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
