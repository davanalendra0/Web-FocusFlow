interface PlaceholderPageProps {
  title: string;
}

export default function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <section className="py-6">
      <h1 className="font-display text-[22px] font-extrabold">{title}</h1>
      <p className="mt-2 text-muted">This page is not built yet.</p>
    </section>
  );
}