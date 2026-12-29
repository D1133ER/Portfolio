interface WindowsXpLogoProps {
  className?: string;
  /** Disable the boot entrance keyframes for static / already-revealed screens. */
  animated?: boolean;
}

/**
 * Shared Microsoft Windows XP flag + wordmark.
 *
 * Used by the boot screen and the logoff/shutdown/restart power screen so the
 * branding stays identical across every transition (and matches the static
 * landing shell's boot markup).
 */
export default function WindowsXpLogo({ className = '', animated = true }: WindowsXpLogoProps) {
  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div className={`flex gap-[2px] mb-1${animated ? ' xp-boot-flag' : ''}`} aria-hidden="true">
        <div className="w-[22px] h-[22px] rounded-tl-full bg-red-500" />
        <div className="w-[22px] h-[22px] rounded-tr-full bg-green-500" />
        <div className="w-[22px] h-[22px] rounded-bl-full bg-blue-500" />
        <div className="w-[22px] h-[22px] rounded-br-full bg-orange-400" />
      </div>

      <div className={animated ? 'xp-boot-title' : undefined}>
        <span className="text-white text-[22px] sm:text-[28px] tracking-wide">
          Microsoft{' '}
          <span className="text-orange-400 italic font-bold">Windows XP</span>
        </span>
      </div>

      <div className={`text-gray-400 text-[13px] -mt-1${animated ? ' xp-boot-sub' : ''}`}>
        Professional
      </div>
    </div>
  );
}
