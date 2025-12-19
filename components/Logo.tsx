
import React from 'react';
import logoImg from '../assets/Eletromidia Horizontal (3).png';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ size = 'medium', className = '' }) => {
  const sizes = {
    small: 'h-6',
    medium: 'h-8',
    large: 'h-12'
  };

  return (
    <div className={`flex items-center ${className}`}>
      <img 
        src={logoImg} 
        alt="Eletromidia" 
        className={`${sizes[size]} w-auto object-contain select-none`}
        draggable={false}
      />
    </div>
  );
};

export default Logo;
