export default function LoadingState({ label = "Loading" }) {
  return (
    <div className="flex min-h-72 items-center justify-center rounded-md border border-line bg-white">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
        <span className="h-3 w-3 animate-ping rounded-full bg-teal-600" />
        {label}
      </div>
    </div>
  );
}
