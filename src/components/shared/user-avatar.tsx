'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

type AvatarDisplaySize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const sizeClasses: Record<AvatarDisplaySize, string> = {
  xs: 'size-5 text-[9px]',
  sm: 'size-6 text-[10px]',
  md: 'size-8 text-xs',
  lg: 'size-11 text-sm',
  xl: 'size-20 text-xl',
};

interface UserAvatarProps {
  fullName: string;
  initials: string;
  avatarUrl?: string;
  size?: AvatarDisplaySize;
  className?: string;
}

export function UserAvatar({
  fullName,
  initials,
  avatarUrl,
  size = 'md',
  className,
}: UserAvatarProps) {
  return (
    <Avatar
      className={cn(
        'shrink-0 ring-1 ring-[#C2A061]/30 after:hidden',
        sizeClasses[size],
        className
      )}
    >
      {avatarUrl && <AvatarImage src={avatarUrl} alt={fullName} />}
      <AvatarFallback className="bg-[#3B241B] font-semibold text-[#C2A061] text-[inherit]">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
