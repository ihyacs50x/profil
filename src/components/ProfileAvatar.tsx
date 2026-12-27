import { useEffect, useState } from 'react';
import { getInitials } from '../utils/storage';

interface ProfileAvatarProps {
  src: string;
  name: string;
  sizeClass?: string;
}

export function ProfileAvatar({
  src,
  name,
  sizeClass = 'h-32 w-32 sm:h-36 sm:w-36',
}: ProfileAvatarProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={`Inisial foto profil ${name}`}
        className={`${sizeClass} shrink-0 rounded-full bg-teal-800 dark:bg-teal-900 text-zinc-50 flex items-center justify-center font-semibold tracking-tight text-3xl sm:text-4xl border border-zinc-200 dark:border-zinc-800 select-none`}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Foto profil ${name}`}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${sizeClass} shrink-0 rounded-full object-cover object-center bg-zinc-200 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800`}
    />
  );
}
