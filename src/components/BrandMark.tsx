import React from 'react';

interface BrandHouseIconProps {
  className?: string;
}

export const BrandHouseIcon: React.FC<BrandHouseIconProps> = ({
  className = 'w-10 h-10 rounded-xl',
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#0F1A30" />
      <path
        d="M12 30 L32 13 L52 30"
        fill="none"
        stroke="#C9A227"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="20"
        y="30"
        width="24"
        height="21"
        rx="2"
        fill="none"
        stroke="#C9A227"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};
