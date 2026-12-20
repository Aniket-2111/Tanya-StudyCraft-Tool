import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'h-7 w-7' }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="64" height="64" rx="14" fill="#0a0a0a" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="12.5"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.22"
        strokeWidth="2"
      />
      <g
        fill="none"
        stroke="#ffffff"
        strokeWidth="6.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M27.2 22.8C26.4 19.6 23.6 18 19.8 18C15.5 18 12.6 20.4 12.6 24.2C12.6 28 15.8 29.6 20.1 31C24.6 32.4 27.6 34.1 27.6 38.6C27.6 43 24.3 46 19.4 46C15.2 46 12.4 43.9 11.7 40.7" />
        <path d="M51.5 23.8C50.1 19.9 47 18 43.1 18C38.1 18 35.4 22.6 35.4 32C35.4 41.4 38.1 46 43.1 46C47 46 50.1 44.1 51.5 40.2" />
      </g>
    </svg>
  );
}
