import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-xl overflow-hidden bg-black border border-[#D4AF37]/45 shadow-md shadow-[#D4AF37]/10 shrink-0 ${className}`}
    >
      <img
        src="/icons/aurix-logo.jpg"
        alt="AURIX Commodity Calculator Logo"
        className="w-full h-full object-cover"
      />
    </div>
  );
};
