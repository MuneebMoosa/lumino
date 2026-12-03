'use client';

export default function RouteError({ reset }) {
  return <main id="main" className="wrap catalog">
    <div className="panel admin-panel">
      <h1>Lumino is temporarily unavailable</h1>
      <p>We couldn’t load this page. Please try again.</p>
      <button className="btn" type="button" onClick={reset}>Try again</button>
    </div>
  </main>;
}
