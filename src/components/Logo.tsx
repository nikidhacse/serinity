import React from 'react';
import { cn } from '../lib/utils';

interface LogoProps {
  className?: string;
  size?: number;
}

export default function Logo({ className, size = 100 }: LogoProps) {
  return (
    <div 
      className={cn("relative flex items-center justify-center rounded-full bg-[#FDFDFB] shadow-sm border border-[#E5E5E0] overflow-hidden", className)} 
      style={{ width: size, height: size }}
    >
      <svg 
        width="90%" 
        height="90%" 
        viewBox="0 0 400 400" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* 5-Point Crown */}
        <g transform="translate(145, 110) scale(1.1)">
          {/* Base of the crown */}
          <path 
            d="M10 45C10 40 100 40 100 45L100 50C100 55 10 55 10 50Z" 
            fill="#B59449" 
          />
          
          {/* Points */}
          <path 
            d="M10 45L0 20L25 35L55 0L85 35L110 20L100 45H10Z" 
            fill="#B59449" 
          />
          
          {/* Circles on points */}
          <circle cx="0" cy="18" r="4" fill="#B59449" />
          <circle cx="25" cy="33" r="4" fill="#B59449" />
          <circle cx="55" cy="-2" r="5" fill="#B59449" />
          <circle cx="85" cy="33" r="4" fill="#B59449" />
          <circle cx="110" cy="18" r="4" fill="#B59449" />
        </g>

        {/* Text "Serenity" */}
        <text 
          x="200" 
          y="225" 
          textAnchor="middle" 
          fontFamily="'Playfair Display', serif" 
          fontSize="84" 
          fontWeight="500" 
          fill="#1A4D4D"
          letterSpacing="-1"
        >
          Serenity
        </text>

        {/* Sage Swoosh with Loop */}
        <path 
          d="M40 220C20 220 20 240 50 245C80 250 120 280 200 280C280 280 320 260 360 265" 
          stroke="#8E9277" 
          strokeWidth="12" 
          strokeLinecap="round"
          fill="none"
        />
        <path 
          d="M40 220C60 220 80 240 50 245" 
          stroke="#8E9277" 
          strokeWidth="8" 
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  );
}
