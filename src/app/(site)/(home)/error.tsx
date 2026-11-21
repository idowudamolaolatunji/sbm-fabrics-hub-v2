"use client";

// Mirrors the original "/" route errorComponent.
export default function HomeError() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-serif text-3xl font-bold text-foreground">Welcome to SBM Fabrics Hub</h1>
      <p className="mt-3 text-muted-foreground">We couldn't load featured fabrics right now.</p>
    </div>
  );
}
