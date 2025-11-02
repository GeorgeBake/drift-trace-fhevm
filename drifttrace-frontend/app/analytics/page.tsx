"use client";

import { useWalletEthersSigner } from "@/hooks/wallet/useWalletEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useCommute } from "@/hooks/useCommute";
import { StatsCard } from "@/components/StatsCard";
import { ChainMismatchBanner } from "@/components/ChainMismatchBanner";
import Link from "next/link";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const EXPECTED_CHAIN_ID = 31337;

const TRANSPORTATION_MODES = [
  "Metro/Subway",
  "Bus",
  "Bicycle",
  "Walking",
  "Driving (solo)",
  "Carpool",
  "Motorcycle",
  "Other",
];

// Carbon coefficients in g CO2/km (approximate)
const CARBON_COEFFICIENTS = [40, 80, 0, 0, 200, 100, 150, 100];

export default function Analytics() {
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    ethersBrowserProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useWalletEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: isConnected,
  });

  const commute = useCommute({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    ethersBrowserProvider,
    sameChain,
    sameSigner,
    autoRefresh: true, // Enable automatic refresh on mount
  });

  if (!isConnected) {
    return (
      <main className="min-h-screen container mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8">Environmental Impact</h1>
        <div className="max-w-4xl mx-auto bg-card p-8 rounded-lg border border-border text-center">
          <p className="text-muted-foreground mb-6">
            Please connect your wallet to view carbon footprint analysis.
          </p>
          <button
            onClick={connect}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition"
          >
            Connect Wallet
          </button>
        </div>
      </main>
    );
  }

  if (commute.isDeployed === false) {
    return (
      <main className="min-h-screen container mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8">Environmental Impact</h1>
        <div className="max-w-4xl mx-auto bg-card p-8 rounded-lg border border-border">
          <p className="text-muted-foreground mb-4">
            FHECommuteTracker contract is not deployed on this network.
          </p>
        </div>
      </main>
    );
  }

  // Calculate carbon saved (simplified calculation)
  // Note: This is a frontend approximation. For accurate calculation, use contract's getTotalCarbonSaved()
  let totalCarbonSaved = 0;
  let carbonByMode: { mode: string; carbon: number; percentage: number }[] = [];

  // Check if we have decrypted mode distribution data
  const hasDecryptedModeData = commute.modeDistribution && commute.modeDistribution.some(
    (item) => item.clear !== undefined && typeof item.clear === "bigint" && Number(item.clear) > 0
  );

  if (hasDecryptedModeData && commute.modeDistribution && commute.totalCommutes) {
    const totalCommutes = Number(commute.totalCommutes);
    const modeCounts = commute.modeDistribution.map((item) =>
      typeof item.clear === "bigint" ? Number(item.clear) : 0
    );

    // Estimate: average 30 minutes commute ≈ 15 km (at 30 km/h average)
    const estimatedKmPerCommute = 15;
    let totalCarbonEmitted = 0;

    modeCounts.forEach((count, index) => {
      const carbonPerCommute =
        (CARBON_COEFFICIENTS[index] * estimatedKmPerCommute) / 1000; // Convert to kg
      const modeCarbon = count * carbonPerCommute;
      totalCarbonEmitted += modeCarbon;

      if (count > 0) {
        carbonByMode.push({
          mode: TRANSPORTATION_MODES[index],
          carbon: modeCarbon,
          percentage: 0, // Will calculate after
        });
      }
    });

    // Calculate percentage
    if (totalCarbonEmitted > 0) {
      carbonByMode = carbonByMode.map((item) => ({
        ...item,
        percentage: Math.round((item.carbon / totalCarbonEmitted) * 100),
      }));
    }

    // Carbon saved vs all driving
    const allDrivingCarbon =
      totalCommutes * ((CARBON_COEFFICIENTS[4] * estimatedKmPerCommute) / 1000);
    totalCarbonSaved = allDrivingCarbon - totalCarbonEmitted;
  }

  return (
    <main className="min-h-screen container mx-auto px-4 py-12">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Environmental Impact</h1>

        <ChainMismatchBanner expectedChainId={EXPECTED_CHAIN_ID} />

        {fhevmStatus === "loading" && (
          <div className="bg-blue-500/10 border border-blue-500 text-blue-700 dark:text-blue-300 p-4 rounded-md mb-4">
            Initializing FHEVM...
          </div>
        )}

        {fhevmError && (
          <div className="bg-destructive/10 border border-destructive text-destructive p-4 rounded-md mb-4">
            FHEVM Error: {fhevmError.message}
          </div>
        )}

        {commute.message && (
          <div
            className={`p-4 rounded-md mb-4 ${
              commute.message.includes("failed") || commute.message.includes("error") || commute.message.includes("Error")
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary"
            }`}
          >
            {commute.message}
          </div>
        )}

        {/* Carbon Saved Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <StatsCard
            title="Total Carbon Saved"
            value={
              hasDecryptedModeData && totalCarbonSaved > 0
                ? `${(totalCarbonSaved / 1000).toFixed(2)} tons CO₂`
                : hasDecryptedModeData
                ? "Calculating..."
                : "—"
            }
            subtitle={
              hasDecryptedModeData && commute.totalCommutes
                ? `Based on ${Number(commute.totalCommutes).toLocaleString()} commutes`
                : hasDecryptedModeData
                ? "Processing data..."
                : commute.totalCommutes
                ? "Decrypt mode distribution to calculate"
                : undefined
            }
            loading={commute.isRefreshing}
          />

          <StatsCard
            title="Status"
            value={
              hasDecryptedModeData
                ? "Data Decrypted"
                : commute.modeDistribution && commute.modeDistribution.length > 0
                ? "Data Available"
                : "No Data"
            }
            subtitle={
              hasDecryptedModeData
                ? "Carbon breakdown ready"
                : commute.modeDistribution && commute.modeDistribution.length > 0
                ? "Decrypt mode distribution to view carbon breakdown"
                : "Submit commute data first"
            }
            loading={commute.isRefreshing}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mb-8">
          <button
            onClick={commute.refreshStats}
            disabled={commute.isRefreshing || !commute.canRefresh}
            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:opacity-90 transition disabled:opacity-50"
          >
            {commute.isRefreshing ? "Refreshing..." : "Refresh Data"}
          </button>

          {commute.totalCommutes && commute.totalCommutes > BigInt(0) && (
            <button
              onClick={commute.decryptStats}
              disabled={commute.isDecrypting || !fhevmInstance}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition disabled:opacity-50"
            >
              {commute.isDecrypting ? "Decrypting..." : "Decrypt Carbon Data"}
            </button>
          )}

          <Link
            href="/dashboard"
            className="px-4 py-2 border border-border rounded-md hover:bg-accent transition"
          >
            View Dashboard
          </Link>
        </div>

        {/* Carbon by Mode */}
        {carbonByMode.length > 0 && (
          <div className="bg-card p-6 rounded-lg border border-border mb-6 shadow-sm">
            <h2 className="text-2xl font-semibold mb-6 text-foreground">
              Carbon Emissions by Mode
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Pie Chart */}
              <div className="w-full">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={carbonByMode.map((item) => ({
                        name: item.mode.replace(/ \(.*\)/, ""),
                        value: item.carbon,
                        percentage: item.percentage,
                      }))}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percentage }) =>
                        `${name}: ${percentage}%`
                      }
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {carbonByMode.map((_, index) => {
                        const colors = [
                          "hsl(var(--chart-1))",
                          "hsl(var(--chart-2))",
                          "hsl(var(--chart-3))",
                          "hsl(var(--chart-4))",
                          "hsl(var(--chart-5))",
                          "hsl(var(--chart-1))",
                          "hsl(var(--chart-2))",
                          "hsl(var(--chart-3))",
                        ];
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={colors[index % colors.length]}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                      formatter={(value: number) => [`${value.toFixed(2)} kg CO₂`, "Carbon"]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              {/* Bar Chart */}
              <div className="w-full">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={carbonByMode.map((item) => ({
                      name: item.mode.replace(/ \(.*\)/, ""),
                      carbon: item.carbon,
                      percentage: item.percentage,
                    }))}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={100}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    />
                    <YAxis
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                      label={{
                        value: "kg CO₂",
                        angle: -90,
                        position: "insideLeft",
                        style: { fill: "hsl(var(--muted-foreground))" },
                      }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                      formatter={(value: number, name: string) => {
                        if (name === "carbon") {
                          return [`${value.toFixed(2)} kg CO₂`, "Carbon"];
                        }
                        return [`${value}%`, "Percentage"];
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="carbon"
                      fill="hsl(var(--chart-2))"
                      radius={[8, 8, 0, 0]}
                      name="Carbon (kg CO₂)"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            {/* Detailed List */}
            <div className="space-y-2">
              {carbonByMode.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 p-2 rounded-md hover:bg-muted/50 transition-colors"
                >
                  <div className="w-40 text-sm font-medium text-foreground">
                    {item.mode}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-muted rounded-full h-6 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: `hsl(var(--chart-${((index % 5) + 1)}))`,
                          }}
                        />
                      </div>
                      <span className="text-sm font-medium text-foreground min-w-[120px] text-right">
                        {item.carbon.toFixed(2)} kg CO₂ ({item.percentage}%)
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {commute.modeDistribution && commute.modeDistribution.length > 0 && (
          <div className="bg-card p-6 rounded-lg border border-border">
            <h2 className="text-2xl font-semibold mb-4">Recommendations</h2>
            <div className="space-y-3 text-muted-foreground">
              <p>
                Based on aggregate commute patterns, here are suggestions to reduce
                environmental impact:
              </p>
              <ul className="list-disc list-inside space-y-2">
                {carbonByMode.some((m) => m.mode.includes("Driving")) && (
                  <li>
                    Consider carpooling or public transportation to reduce solo driving
                    emissions.
                  </li>
                )}
                {commute.peakHoursDistribution &&
                  commute.peakHoursDistribution.some(
                    (h) => typeof h.clear === "bigint" && Number(h.clear) > 10
                  ) && (
                    <li>
                      Peak hour congestion detected. Flexible work hours could help
                      distribute traffic.
                    </li>
                  )}
                <li>
                  Track your carbon footprint over time to see the impact of sustainable
                  transportation choices.
                </li>
              </ul>
            </div>
          </div>
        )}

        {(!commute.modeDistribution || commute.modeDistribution.length === 0) && (
          <div className="bg-card p-6 rounded-lg border border-border text-center">
            <p className="text-muted-foreground mb-4">
              No data available yet. Submit commute data and decrypt statistics to view
              carbon footprint analysis.
            </p>
            <div className="flex gap-4 justify-center">
              <Link
                href="/submit"
                className="px-6 py-3 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition"
              >
                Submit Commute
              </Link>
              <Link
                href="/dashboard"
                className="px-6 py-2 border border-border rounded-md hover:bg-accent transition"
              >
                View Dashboard
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
