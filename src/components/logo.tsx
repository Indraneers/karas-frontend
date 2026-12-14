export function Logo({ src, className }: { src?: string, className?: string }) {
  return (
    <div>
      <img className={className} src={src || '/logo.png'} alt="Logo" />
    </div>
  );
}
