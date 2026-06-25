import logo from '@/assets/logo.png';

interface BrandProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const sizeMap = {
  sm: { img: 'w-12 h-12', text: 'text-xl' },
  md: { img: 'w-20 h-20', text: 'text-3xl' },
  lg: { img: 'w-28 h-28', text: 'text-4xl' },
};

export default function Brand({ size = 'md', showWordmark = false, className = '' }: BrandProps) {
  const s = sizeMap[size];
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <img
        src={logo}
        alt="Nuse"
        className={`${s.img} object-contain`}
        draggable={false}
      />
      {showWordmark && (
        <span className={`${s.text} font-bold text-primary tracking-tight mt-1`}>
          Nuse
        </span>
      )}
    </div>
  );
}
