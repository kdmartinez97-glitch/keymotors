import React from 'react';

interface FuelGaugeBadgeProps {
  variant?: 'compact' | 'detailed';
  theme?: 'light' | 'dark';
}

const FuelGaugeSvg: React.FC<{ className?: string; isDark?: boolean }> = ({
  className,
  isDark = false,
}) => {
  const strokeMain = isDark ? '#E2E8F0' : '#0F172A';
  const pumpScreen = isDark ? '#0F172A' : '#F8FAFC';
  const needleRed = isDark ? '#EF4444' : '#DC2626';
  const fullGreen = isDark ? '#34D399' : '#047857';

  return (
    <svg
      viewBox="0 0 120 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Indicador de gasolina marcando tanque lleno"
    >
      {/* Arco principal del marcador */}
      <path
        d="M 17.5 46.6 A 44 44 0 0 1 102.5 46.6"
        stroke={strokeMain}
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Marcas de nivel */}
      {/* Marca E (bajo - rojo) */}
      <line x1="17.5" y1="46.6" x2="29.1" y2="49.7" stroke={needleRed} strokeWidth="3.8" strokeLinecap="round" />
      <line x1="23.4" y1="33.6" x2="30.1" y2="38.0" stroke={strokeMain} strokeWidth="2.4" strokeLinecap="round" />
      <line x1="33.2" y1="23.1" x2="38.1" y2="29.4" stroke={strokeMain} strokeWidth="2.4" strokeLinecap="round" />
      <line x1="45.9" y1="16.3" x2="48.4" y2="23.9" stroke={strokeMain} strokeWidth="2.4" strokeLinecap="round" />
      {/* Marca central 1/2 */}
      <line x1="60" y1="14" x2="60" y2="26" stroke={strokeMain} strokeWidth="3.8" strokeLinecap="round" />
      <line x1="74.1" y1="16.3" x2="71.6" y2="23.9" stroke={strokeMain} strokeWidth="2.4" strokeLinecap="round" />
      <line x1="86.8" y1="23.1" x2="81.9" y2="29.4" stroke={strokeMain} strokeWidth="2.4" strokeLinecap="round" />
      <line x1="96.6" y1="33.6" x2="89.9" y2="38.0" stroke={strokeMain} strokeWidth="2.4" strokeLinecap="round" />
      {/* Marca F (lleno) */}
      <line x1="102.5" y1="46.6" x2="90.9" y2="49.7" stroke={strokeMain} strokeWidth="3.8" strokeLinecap="round" />

      {/* Ícono de bomba de gasolina */}
      <rect x="54.5" y="32.5" width="9" height="12.5" rx="1.4" fill={strokeMain} />
      <rect x="56.1" y="34.2" width="5.8" height="3.8" rx="0.6" fill={pumpScreen} />
      <rect x="53.2" y="44.2" width="11.6" height="1.8" rx="0.6" fill={strokeMain} />
      <path
        d="M54.5 36.2 L52.1 37.8 L52.1 42.6 Q52.1 44 53.5 44"
        stroke={strokeMain}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path d="M65.4 36.8 L68.6 38.8 L65.4 40.8 Z" fill={strokeMain} />

      {/* Pivote central */}
      <circle cx="60" cy="58" r="6.5" fill={strokeMain} />

      {/* Aguja roja apuntando a F (tanque lleno) */}
      <line
        x1="51.8"
        y1="61.7"
        x2="94.5"
        y2="42.6"
        stroke={needleRed}
        strokeWidth="4.2"
        strokeLinecap="round"
      />

      {/* Etiquetas E / F */}
      <text
        x="15"
        y="70"
        textAnchor="middle"
        fill={strokeMain}
        fontSize="16"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        E
      </text>
      <text
        x="105"
        y="70"
        textAnchor="middle"
        fill={fullGreen}
        fontSize="16"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        F
      </text>
    </svg>
  );
};

export const FuelGaugeBadge: React.FC<FuelGaugeBadgeProps> = ({
  variant = 'compact',
  theme = 'light',
}) => {
  const isDark = theme === 'dark';

  if (variant === 'detailed') {
    return (
      <div
        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
          isDark
            ? 'bg-slate-950/90 border-slate-700/80'
            : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="flex items-center gap-4">
          <div className="w-24 h-[60px] flex-shrink-0 flex items-center justify-center">
            <FuelGaugeSvg className="w-24 h-[60px]" isDark={isDark} />
          </div>
          <div>
            <p className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Política de Combustible: Tanque Lleno
            </p>
            <p className={isDark ? 'text-slate-400' : 'text-slate-600'}>
              Todos los vehículos se entregan con el tanque lleno y deben devolverse en el mismo nivel.
            </p>
          </div>
        </div>

        <span
          className={`self-start sm:self-center px-3 py-1 rounded-full border font-semibold text-[11px] whitespace-nowrap ${
            isDark
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          Lleno → Lleno (100%)
        </span>
      </div>
    );
  }

  return (
    <div
      className={`p-3.5 rounded-xl border flex items-center gap-3.5 ${
        isDark
          ? 'bg-slate-950/90 border-slate-700/80'
          : 'mt-3 p-3 bg-slate-50 border-slate-200/80'
      }`}
    >
      <div className="w-20 h-[52px] flex-shrink-0 flex items-center justify-center">
        <FuelGaugeSvg className="w-20 h-[52px]" isDark={isDark} />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`text-[11px] font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {isDark ? 'Política de Gasolina: Tanque Lleno' : 'Tanque Lleno'}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
              isDark
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            100% F
          </span>
        </div>
        <p className={`text-[10px] leading-tight mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          {isDark
            ? 'Se entrega con el tanque lleno y deberá devolverse en el mismo nivel.'
            : 'Se entrega lleno y se devuelve igual'}
        </p>
      </div>
    </div>
  );
};
