import { cn } from '@/lib/utils';
import logoMark from '@/assets/logo-mark.png';

type BrandLogoProps = {
  className?: string;
  imgClassName?: string;
  showIcon?: boolean;
  showWordmark?: boolean;
  alt?: string;
};

export function BrandLogo({
  className,
  imgClassName,
  showIcon = true,
  showWordmark = true,
  alt = 'Athena Web Studio',
}: BrandLogoProps) {
  return (
    <span
      className={cn(
        'inline-flex min-w-0 items-center gap-2.5 text-slate-800 dark:text-white',
        className,
      )}
    >
      {showIcon && (
        <img
          src={logoMark}
          alt={showWordmark ? '' : alt}
          aria-hidden={showWordmark ? true : undefined}
          width={56}
          height={56}
          className={cn('h-10 w-10 shrink-0 object-contain', imgClassName)}
        />
      )}
      {showWordmark && (
        <span className="whitespace-nowrap text-base font-bold leading-snug tracking-tight text-current sm:text-2xl">
          Web Studio
        </span>
      )}
    </span>
  );
}
