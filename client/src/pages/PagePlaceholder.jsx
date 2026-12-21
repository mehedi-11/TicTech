export default function PagePlaceholder({ title, description }) {
  return (
    <section className="rounded border border-gray-200 bg-white p-5">
      <h1 className="text-lg font-bold text-gray-900">{title}</h1>
      <p className="mt-1 text-sm text-gray-600">{description}</p>
    </section>
  );
}
