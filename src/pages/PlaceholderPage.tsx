export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <h1 className="font-display text-[22px] font-extrabold">{title}</h1>
      <p className="mt-2 text-muted">This page is not built yet.</p>
    </>
  );
}