import { useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface SkeletonImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  skeletonClassName?: string;
}

/** Image with a pulsing skeleton placeholder until loaded (or errored). */
export function SkeletonImage({
  className,
  wrapperClassName,
  skeletonClassName,
  onLoad,
  onError,
  ...props
}: SkeletonImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={cn('relative h-full w-full overflow-hidden', wrapperClassName)}>
      {!loaded && (
        <div
          aria-hidden="true"
          className={cn('absolute inset-0 animate-pulse bg-slate-200', skeletonClassName)}
        />
      )}
      <img
        {...props}
        onLoad={(event) => {
          setLoaded(true);
          onLoad?.(event);
        }}
        onError={(event) => {
          setLoaded(true);
          onError?.(event);
        }}
        className={cn(
          className,
          'transition-opacity duration-300',
          loaded ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  );
}
