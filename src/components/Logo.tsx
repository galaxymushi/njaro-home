export default function Logo({ className }: { className?: string }) {
  return <img src="/favicon.svg" alt="" aria-hidden="true" className={className} draggable={false} />;
}