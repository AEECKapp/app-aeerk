import React from 'react';
import clsx from 'clsx';

export default function Timeline({ items }) {
  return (
    <div className="relative">
      {/* Ligne verticale */}
      <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-gradient-to-b from-emerald-500 via-emerald-300 to-gold-300" />

      <div className="space-y-6">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <div key={item.year} className="relative flex gap-5 pl-12">
              {/* Pastille */}
              <div className={clsx(
                'absolute left-0 w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm border-2 z-10',
                isLast
                  ? 'bg-gold-500 border-gold-300 text-white'
                  : 'bg-emerald-600 border-emerald-300 text-white'
              )}>
                <span className="text-[10px] font-black leading-none text-center px-0.5">{item.year}</span>
              </div>

              {/* Contenu */}
              <div className={clsx(
                'flex-1 rounded-2xl p-4 border transition-all',
                isLast
                  ? 'bg-gold-50 border-gold-200'
                  : 'bg-white border-gray-100 shadow-sm'
              )}>
                <div className="flex items-start justify-between gap-2">
                  <p className={clsx(
                    'font-bold text-sm leading-tight',
                    isLast ? 'text-gold-800' : 'text-gray-900'
                  )}>
                    {item.title}
                  </p>
                  <span className={clsx(
                    'text-xs font-mono font-bold px-2 py-0.5 rounded-full flex-shrink-0',
                    isLast ? 'bg-gold-200 text-gold-800' : 'bg-emerald-100 text-emerald-700'
                  )}>
                    {item.year}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
