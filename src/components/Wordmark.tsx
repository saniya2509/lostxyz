interface WordmarkProps {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export function Wordmark({ tone = 'dark', size = 'md' }: WordmarkProps) {
  const isLight = tone === 'light';
  const topClass = isLight ? 'text-white' : 'text-[#1B2733]';
  const ampClass = isLight ? 'text-[#F5B4A3]' : 'text-[#C45B41]';
  const bottomClass = isLight ? 'text-white/92' : 'text-[#4A6B8A]';

  const sizeClasses = {
    sm: { main: 'text-[17px] leading-[0.95]', amp: 'text-[13px]' },
    md: { main: 'text-[21px] leading-[0.94]', amp: 'text-[15px]' },
    lg: { main: 'text-[34px] leading-[0.93]', amp: 'text-[24px]' },
  }[size];

  return (
    <span className="inline-flex flex-col font-bold tracking-[-0.03em] select-none" aria-label="Lost & Found">
      <span className={`${sizeClasses.main} ${topClass}`}>Lost</span>
      <span className={`${sizeClasses.main} ${bottomClass} flex items-baseline gap-1`}>
        <span className={`${sizeClasses.amp} font-semibold ${ampClass}`}>&amp;</span>
        <span>Found</span>
      </span>
    </span>
  );
}
