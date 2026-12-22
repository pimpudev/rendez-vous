export default function BrandWordmark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`brand-wordmark ${className}`}>
      Rendez<span className="brand-wordmark-hyphen">-</span>Vous
    </span>
  );
}