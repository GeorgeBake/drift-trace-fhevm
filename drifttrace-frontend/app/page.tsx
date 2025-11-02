"use client";

import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            DriftTrace
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Privacy-Preserving Commute Analytics
          </p>
          <p className="text-lg mb-12">
            Analyze commute patterns without exposing individual data
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/dashboard"
              className="px-6 py-3 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition"
            >
              Get Started
            </Link>
            <Link
              href="/about"
              className="px-6 py-3 border border-border rounded-md hover:bg-accent transition"
            >
              Learn More
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          <div className="p-6 bg-card rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-2">Private by Design</h3>
            <p className="text-muted-foreground">
              Your commute details are encrypted end-to-end using FHEVM
            </p>
          </div>
          <div className="p-6 bg-card rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-2">Aggregate Insights</h3>
            <p className="text-muted-foreground">
              Organizations see trends, not individuals
            </p>
          </div>
          <div className="p-6 bg-card rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-2">Carbon Tracking</h3>
            <p className="text-muted-foreground">
              Measure environmental impact collectively
            </p>
          </div>
          <div className="p-6 bg-card rounded-lg border border-border">
            <h3 className="text-xl font-semibold mb-2">Secure & Transparent</h3>
            <p className="text-muted-foreground">
              All operations on-chain, verifiable by anyone
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
        <div className="max-w-4xl mx-auto grid md:grid-cols-4 gap-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold text-primary-foreground">
              1
            </div>
            <h3 className="font-semibold mb-2">Connect Wallet</h3>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold text-primary-foreground">
              2
            </div>
            <h3 className="font-semibold mb-2">Submit Commute Data</h3>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold text-primary-foreground">
              3
            </div>
            <h3 className="font-semibold mb-2">View Statistics</h3>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold text-primary-foreground">
              4
            </div>
            <h3 className="font-semibold mb-2">Track Impact</h3>
          </div>
        </div>
      </section>
    </main>
  );
}




