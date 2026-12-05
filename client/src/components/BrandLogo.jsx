const SIZE_CLASSES = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
  xl: 'h-14 w-14',
};

const BrandLogo = ({ size = 'md', className = '', alt = 'PingSpace' }) => {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <img
      src="/pingspace-logo.png"
      alt={alt}
      decoding="async"
      draggable={false}
      className={`${sizeClass} shrink-0 select-none object-contain ${className}`.trim()}
    />
  );
};

export default BrandLogo;
