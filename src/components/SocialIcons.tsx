type IconProps = { className?: string };

export function ThreadsIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M12.2 4.2c3.7 0 6.3 2.2 6.7 5.7.2 1.8-.3 3.4-1.4 4.6-1.2 1.3-3 2-5.2 2-2.8 0-4.8-1.3-5.6-3.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M8.1 8.4c.7-1.8 2.3-2.9 4.3-2.9 2.8 0 4.5 1.8 4.5 4.4 0 3.3-2.2 5.5-5.2 5.5-1.6 0-2.8-.7-3.3-1.8-.5-1.2 0-2.5 1.4-3.1 1.6-.7 4.1-.4 5.6.7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function InstagramIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <rect x="4" y="4" width="16" height="16" rx="5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="3.4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="16.6" cy="7.4" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function TikTokIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path
        d="M14 5.2c.6 2.3 2.2 3.8 4.5 4.1v2.5c-1.6 0-3.1-.5-4.4-1.4v5.3c0 3.1-2.4 5.3-5.4 5.3S3.4 18.8 3.4 15.7 5.8 10.4 8.8 10.4c.4 0 .8 0 1.2.1v2.7c-.4-.2-.8-.2-1.2-.2-1.6 0-2.8 1.2-2.8 2.7s1.2 2.7 2.8 2.7 2.8-1.2 2.8-2.7V5.2H14Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function YouTubeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <rect x="3.2" y="6.4" width="17.6" height="11.2" rx="3.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10.4 9.6v4.8l4.4-2.4-4.4-2.4Z" fill="currentColor" />
    </svg>
  );
}

export function socialIcon(platform: string) {
  switch (platform) {
    case "Threads":
      return ThreadsIcon;
    case "Instagram":
      return InstagramIcon;
    case "TikTok":
      return TikTokIcon;
    case "YouTube":
      return YouTubeIcon;
    default:
      return InstagramIcon;
  }
}
