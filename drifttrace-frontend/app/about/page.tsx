"use client";

import Link from "next/link";

export default function About() {
  return (
    <main className="min-h-screen container mx-auto px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">About DriftTrace</h1>
        
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Project Overview</h2>
          <p className="text-muted-foreground mb-4">
            DriftTrace is a privacy-preserving commute analytics dashboard built on FHEVM 
            (Fully Homomorphic Encryption Virtual Machine). It enables organizations to analyze 
            aggregate commute patterns while ensuring individual travel details remain completely private.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Core Value Proposition</h2>
          <ul className="list-disc list-inside space-y-2 text-muted-foreground">
            <li><strong>Privacy-First:</strong> Individual commute details encrypted on-chain, never exposed</li>
            <li><strong>Aggregate Insights:</strong> Organization-level statistics (mode distribution, peak hours, average duration)</li>
            <li><strong>Environmental Impact:</strong> Calculate carbon footprint trends without revealing personal data</li>
            <li><strong>Compliance-Ready:</strong> GDPR/privacy-compliant analytics for HR and sustainability teams</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Privacy Guarantees</h2>
          <p className="text-muted-foreground mb-4">
            All commute data is encrypted using FHEVM before submission. The smart contract performs 
            aggregations on encrypted data, and only aggregate results (with proper authorization) 
            can be decrypted. Individual data remains private at all times.
          </p>
        </section>

        <div className="mt-8">
          <Link
            href="/"
            className="text-primary hover:underline"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}




