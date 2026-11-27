import { useState } from 'react';
import { getUserInitials, sanitizeAvatarUrl } from '../utils/weeklyChampions';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  rank?: 1 | 2 | 3;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-16 w-16 text-lg',
};

const RANK_RING_CLASSES: Record<1 | 2 | 3, string> = {
  1: 'ring-2 ring-[#e2b714] ring-offset-2 ring-offset-[#26282b]',
  2: 'ring-2 ring-slate-300 ring-offset-2 ring-offset-[#26282b]',
  3: 'ring-2 ring-amber-600 ring-offset-2 ring-offset-[#26282b]',
};

export function UserAvatar({
  name,
  avatarUrl,
  size = 'md',
  rank,
  className = '',
}: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeSrc = !imgFailed ? sanitizeAvatarUrl(avatarUrl) : undefined;
  const initials = getUserInitials(name);
  const sizeCls = SIZE_CLASSES[size];
  const ringCls = rank ? RANK_RING_CLASSES[rank] : 'border border-[#3d4044]';

  if (safeSrc) {
    return (
      <img
        src={safeSrc}
        alt={`${name} profile avatar`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeCls} ${ringCls} shrink-0 rounded-full object-cover bg-[#1e2022] ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeCls} ${ringCls} inline-flex shrink-0 items-center justify-center rounded-full bg-[#323437] font-mono font-bold text-[#e2b714] select-none ${className}`}
    >
      {initials}
    </span>
  );
}
