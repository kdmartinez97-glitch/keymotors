import React, { useId } from 'react';

interface BrandLogoProps {
  subtitle?: string;
  variant?: 'default' | 'admin';
  size?: 'sm' | 'md' | 'lg';
  surface?: 'dark' | 'light';
  showSubtitle?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  subtitle = 'Servicio de Renta de Automóviles',
  variant = 'default',
  size = 'md',
  surface = 'dark',
  showSubtitle = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const isAdmin = variant === 'admin';
  const isLight = surface === 'light';

  const sizeConfig = {
    sm: {
      svg: 'h-8 sm:h-9 w-auto',
      subtitle: 'text-[7.5px] tracking-[0.2em]',
      gap: 'mt-0.5 gap-1.5',
    },
    md: {
      svg: 'h-10 sm:h-11 w-auto',
      subtitle: 'text-[8.5px] tracking-[0.22em]',
      gap: 'mt-1 gap-2',
    },
    lg: {
      svg: 'h-12 sm:h-14 w-auto',
      subtitle: 'text-[9.5px] tracking-[0.22em]',
      gap: 'mt-1.5 gap-2.5',
    },
  }[size];

  const blueStops = isLight
    ? [
        { offset: '0%', color: '#006BB6' },
        { offset: '100%', color: '#005288' },
      ]
    : [
        { offset: '0%', color: '#38BDF8' },
        { offset: '55%', color: '#0EA5E9' },
        { offset: '100%', color: '#0284C7' },
      ];

  const inkStops = isLight
    ? [
        { offset: '0%', color: '#111827' },
        { offset: '100%', color: '#1E293B' },
      ]
    : [
        { offset: '0%', color: '#FFFFFF' },
        { offset: '70%', color: '#F1F5F9' },
        { offset: '100%', color: '#CBD5E1' },
      ];

  const leftLineClass = isLight
    ? 'bg-gradient-to-r from-transparent to-[#005A9C]/75'
    : isAdmin
      ? 'bg-gradient-to-r from-transparent to-amber-400/80'
      : 'bg-gradient-to-r from-transparent to-sky-400/80';

  const rightLineClass = isLight
    ? 'bg-gradient-to-l from-transparent to-[#005A9C]/75'
    : isAdmin
      ? 'bg-gradient-to-l from-transparent to-amber-400/80'
      : 'bg-gradient-to-l from-transparent to-sky-400/80';

  const subtitleTextClass = isLight
    ? 'text-slate-700'
    : isAdmin
      ? 'text-amber-300/90'
      : 'text-slate-200/90';

  return (
    <div className="inline-flex flex-col items-stretch group select-none transition-transform duration-300 group-hover:scale-[1.01]">
      <svg
        viewBox="0 0 430 104"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="KEY MOTORS"
        className={`${sizeConfig.svg} ${
          isLight ? '' : 'drop-shadow-[0_2px_10px_rgba(14,165,233,0.22)]'
        }`}
      >
        <defs>
          <linearGradient id={`${uid}-blue`} x1="0%" y1="0%" x2="100%" y2="100%">
            {blueStops.map((s) => (
              <stop key={s.offset} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>
          <linearGradient id={`${uid}-ink`} x1="0%" y1="0%" x2="100%" y2="100%">
            {inkStops.map((s) => (
              <stop key={s.offset} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>
        </defs>

        {/* Silueta de llave corporativa */}
        <path
          fill={`url(#${uid}-blue)`}
          fillRule="evenodd"
          d="M 73.9 51 L 88 51 L 93 56 L 132 56 L 139 61 L 146 56 L 154 61 L 163 54 L 181 67.5 L 164 82 L 156 74 L 148 82 L 140 74 L 132 82 L 125 76 L 120 79 L 73.9 79 A 33 33 0 1 1 73.9 51 Z M 37 53.5 A 11.5 11.5 0 1 0 37 76.5 A 11.5 11.5 0 1 0 37 53.5 Z"
        />

        {/* Texto KEY */}
        <g transform="translate(110, 46) skewX(-14)">
          <text
            x="0"
            y="0"
            fill={`url(#${uid}-blue)`}
            fontFamily="'Plus Jakarta Sans', 'Montserrat', 'Arial Black', sans-serif"
            fontWeight="800"
            fontSize="46"
            letterSpacing="1.5"
          >
            KEY
          </text>
        </g>

        {/* Silueta aerodinámica de toldo de automóvil */}
        <path
          fill={`url(#${uid}-ink)`}
          d="M 232 43 C 266 22, 308 12, 345 16 C 367 18, 382 28, 393 38 C 404 40, 413 42, 420 45 C 404 47.5, 376 48.5, 342 48.5 C 316 48.5, 290 48, 266 47.5 C 302 45.5, 342 43, 368 38.5 C 360 28, 348 22, 332 21 C 302 19, 266 28, 232 43 Z"
        />

        {/* Texto MOTORS */}
        <g transform="translate(192, 92) skewX(-14)">
          <text
            x="0"
            y="0"
            fill={`url(#${uid}-ink)`}
            fontFamily="'Plus Jakarta Sans', 'Montserrat', 'Arial Black', sans-serif"
            fontWeight="800"
            fontSize="45"
            letterSpacing="1.5"
          >
            MOTORS
          </text>
        </g>
      </svg>

      {showSubtitle && (
        <div className={`flex items-center w-full ${sizeConfig.gap}`}>
          <span className={`h-[1.5px] flex-1 min-w-[14px] ${leftLineClass}`} />
          <span
            className={`${sizeConfig.subtitle} ${subtitleTextClass} whitespace-nowrap font-semibold uppercase leading-none`}
          >
            {subtitle}
          </span>
          <span className={`h-[1.5px] flex-1 min-w-[14px] ${rightLineClass}`} />
        </div>
      )}
    </div>
  );
};
