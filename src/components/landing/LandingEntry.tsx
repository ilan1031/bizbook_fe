"use client";

import dynamic from "next/dynamic";

function LandingLoading() {
  return (
    <main className="landing-loading" role="status" aria-label="Loading BizBooks">
      <span className="landing-loading__spinner" aria-hidden="true" />
      <span>Loading BizBooks...</span>
    </main>
  );
}

const Landing = dynamic(() => import("./Landing"), {
  loading: () => <LandingLoading />,
});

export default function LandingEntry() {
  return <Landing />;
}
