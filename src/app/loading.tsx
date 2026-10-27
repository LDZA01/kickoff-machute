export default function Loading() {
  return (
    <div className="container page" role="status" aria-label="Loading">
      <div className="skeleton mb-8" style={{ height: 70, width: '60%' }} />
      <div className="grid-3">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    </div>
  );
}
