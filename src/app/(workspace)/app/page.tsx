export default function WorkspacePage() {
  return (
    <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-sm font-semibold tracking-widest text-teal-700 uppercase">
        Foundation only
      </p>
      <h1 className="mt-3 text-3xl font-semibold">Workspace</h1>
      <p className="mt-4 leading-7 text-slate-600">
        Authentication and analytical tools are not available in this scaffold.
        The workspace will require sign-in before it can access projects or
        data.
      </p>
    </section>
  );
}
