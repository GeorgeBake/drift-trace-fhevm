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
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const EXPECTED_CHAIN_ID = 31337; // For dev:mock mode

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

export default function Dashboard() {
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
        <h1 className="text-4xl font-bold mb-8">Commute Analytics Dashboard</h1>
        <div className="max-w-4xl mx-auto bg-card p-8 rounded-lg border border-border text-center">
          <p className="text-muted-foreground mb-6">
            Please connect your wallet to view aggregate statistics.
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
        <h1 className="text-4xl font-bold mb-8">Commute Analytics Dashboard</h1>
        <div className="max-w-4xl mx-auto bg-card p-8 rounded-lg border border-border">
          <p className="text-muted-foreground mb-4">
            FHECommuteTracker contract is not deployed on this network.
          </p>
          <p className="text-sm text-muted-foreground">
            Please deploy the contract first or switch to a network where it is deployed.
          </p>
        </div>
      </main>
    );
  }

  const averageDurationMinutes =
    commute.averageDuration?.clear && typeof commute.averageDuration.clear === "bigint"
      ? Number(commute.averageDuration.clear)
      : undefined;

  const delayedCount =
    commute.delayStatistics?.clear && typeof commute.delayStatistics.clear === "bigint"
      ? Number(commute.delayStatistics.clear)
      : undefined;

  const delayedPercentage =
    commute.totalCommutes && delayedCount !== undefined
      ? Math.round((Number(delayedCount) / Number(commute.totalCommutes)) * 100)
      : undefined;

  return (
    <main className="min-h-screen container mx-auto px-4 py-12">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Commute Analytics Dashboard</h1>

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
              commute.message.includes("failed") || commute.message.includes("error")
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary"
            }`}
          >
            {commute.message}
          </div>
        )}

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Total Commutes"
            value={commute.totalCommutes ? Number(commute.totalCommutes).toLocaleString() : "—"}
            loading={commute.isRefreshing}
          />

          <StatsCard
            title="Average Duration"
            value={
              averageDurationMinutes !== undefined
                ? `~${averageDurationMinutes} min`
                : "—"
            }
            subtitle={commute.averageDuration ? "Decrypted" : "Encrypted"}
            loading={commute.isRefreshing}
            onClick={
              !commute.averageDuration && commute.totalCommutes && commute.totalCommutes > BigInt(0)
                ? commute.decryptStats
                : undefined
            }
          />

          <StatsCard
            title="Delayed Commutes"
            value={
              delayedPercentage !== undefined
                ? `${delayedPercentage}%`
                : "—"
            }
            subtitle={
              delayedCount !== undefined
                ? `${delayedCount} out of ${Number(commute.totalCommutes || BigInt(0))}`
                : undefined
            }
            loading={commute.isRefreshing}
            onClick={
              !commute.delayStatistics && commute.totalCommutes && commute.totalCommutes > BigInt(0)
                ? commute.decryptStats
                : undefined
            }
          />

          <StatsCard
            title="Status"
            value={commute.isRefreshing ? "Loading..." : "Ready"}
            subtitle={
              fhevmStatus === "ready" && fhevmInstance
                ? "FHEVM Ready"
                : fhevmStatus
            }
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mb-8">
          <button
            onClick={commute.refreshStats}
            disabled={commute.isRefreshing || !commute.canRefresh}
            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:opacity-90 transition disabled:opacity-50"
          >
            {commute.isRefreshing ? "Refreshing..." : "Refresh Stats"}
          </button>

          {commute.totalCommutes && commute.totalCommutes > BigInt(0) && (
            <button
              onClick={commute.decryptStats}
              disabled={commute.isDecrypting || !fhevmInstance}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition disabled:opacity-50"
            >
              {commute.isDecrypting ? "Decrypting..." : "Decrypt All Stats"}
            </button>
          )}

          <Link
            href="/submit"
            className="px-4 py-2 border border-border rounded-md hover:bg-accent transition"
          >
            Submit Commute
          </Link>
        </div>

        {/* Mode Distribution */}
        {commute.modeDistribution && commute.modeDistribution.length > 0 && (() => {
          const hasDecryptedData = commute.modeDistribution.some(
            (item) => item.clear !== undefined && typeof item.clear === "bigint" && Number(item.clear) > 0
          );
          return (
            <div className="bg-card p-6 rounded-lg border border-border mb-6 shadow-sm">
              <h2 className="text-2xl font-semibold mb-6 text-foreground">
                Transportation Mode Distribution
              </h2>
              {!hasDecryptedData && (
                <div className="mb-4 p-4 bg-muted/50 border border-border rounded-md text-center">
                  <p className="text-sm text-muted-foreground">
                    Data is encrypted. Click "Decrypt All Stats" to view the distribution.
                  </p>
                </div>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pie Chart */}
              <div className="w-full">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={commute.modeDistribution
                        .map((item, index) => {
                          const count = typeof item.clear === "bigint" ? Number(item.clear) : 0;
                          return {
                            name: TRANSPORTATION_MODES[index],
                            value: count,
                          };
                        })
                        .filter((item) => item.value > 0)}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name}: ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {commute.modeDistribution
                        .map((item, index) => {
                          const count = typeof item.clear === "bigint" ? Number(item.clear) : 0;
                          return count > 0;
                        })
                        .filter((v) => v)
                        .map((_, index) => {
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
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              {/* Bar Chart */}
              <div className="w-full">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={commute.modeDistribution.map((item, index) => {
                      const count = typeof item.clear === "bigint" ? Number(item.clear) : 0;
                      const percentage =
                        commute.totalCommutes && commute.totalCommutes > BigInt(0)
                          ? Math.round((count / Number(commute.totalCommutes)) * 100)
                          : 0;
                      return {
                        name: TRANSPORTATION_MODES[index].replace(/ \(.*\)/, ""),
                        count,
                        percentage,
                      };
                    })}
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
                    <YAxis tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                      formatter={(value: number, name: string) => {
                        if (name === "count") {
                          return [value, "Count"];
                        }
                        return [`${value}%`, "Percentage"];
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="count"
                      fill="hsl(var(--chart-1))"
                      radius={[8, 8, 0, 0]}
                      name="Commutes"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            {/* Detailed List */}
            <div className="mt-6 space-y-2">
              {commute.modeDistribution.map((item, index) => {
                const count = typeof item.clear === "bigint" ? Number(item.clear) : 0;
                const percentage =
                  commute.totalCommutes && commute.totalCommutes > BigInt(0)
                    ? Math.round((count / Number(commute.totalCommutes)) * 100)
                    : 0;
                if (count === 0) return null;
                return (
                  <div
                    key={index}
                    className="flex items-center gap-4 p-2 rounded-md hover:bg-muted/50 transition-colors"
                  >
                    <div className="w-40 text-sm font-medium text-foreground">
                      {TRANSPORTATION_MODES[index]}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 bg-muted rounded-full h-6 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${percentage}%`,
                              backgroundColor: `hsl(var(--chart-${((index % 5) + 1)}))`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium text-foreground min-w-[80px] text-right">
                          {count} ({percentage}%)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            </div>
          );
        })()}

        {/* Peak Hours */}
        {commute.peakHoursDistribution && commute.peakHoursDistribution.length > 0 && (() => {
          const hasDecryptedData = commute.peakHoursDistribution.some(
            (item) => item.clear !== undefined && typeof item.clear === "bigint" && Number(item.clear) > 0
          );
          return (
            <div className="bg-card p-6 rounded-lg border border-border mb-6 shadow-sm">
              <h2 className="text-2xl font-semibold mb-6 text-foreground">
                Peak Hours Distribution
              </h2>
              {!hasDecryptedData && (
                <div className="mb-4 p-4 bg-muted/50 border border-border rounded-md text-center">
                  <p className="text-sm text-muted-foreground">
                    Data is encrypted. Click "Decrypt All Stats" to view the distribution.
                  </p>
                </div>
              )}
              <div className="space-y-6">
              {/* Line Chart */}
              <div className="w-full">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart
                    data={commute.peakHoursDistribution.map((item, hour) => {
                      const count = typeof item.clear === "bigint" ? Number(item.clear) : 0;
                      return {
                        hour: String(hour).padStart(2, "0") + ":00",
                        hourNum: hour,
                        count,
                      };
                    })}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="hour"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                      formatter={(value: number) => [value, "Commutes"]}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="hsl(var(--chart-1))"
                      strokeWidth={3}
                      dot={{ fill: "hsl(var(--chart-1))", r: 4 }}
                      activeDot={{ r: 6 }}
                      name="Commutes"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {/* Bar Chart */}
              <div className="w-full">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={commute.peakHoursDistribution.map((item, hour) => {
                      const count = typeof item.clear === "bigint" ? Number(item.clear) : 0;
                      return {
                        hour: String(hour).padStart(2, "0"),
                        count,
                      };
                    })}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="hour"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    />
                    <YAxis tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                      formatter={(value: number) => [value, "Commutes"]}
                      labelFormatter={(label) => `Hour: ${label}:00`}
                    />
                    <Legend />
                    <Bar
                      dataKey="count"
                      fill="hsl(var(--chart-2))"
                      radius={[8, 8, 0, 0]}
                      name="Commutes"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {/* Heatmap Grid */}
              <div>
                <h3 className="text-lg font-medium mb-4 text-foreground">Hourly Heatmap</h3>
                <div className="grid grid-cols-6 md:grid-cols-12 gap-2">
                  {commute.peakHoursDistribution.map((item, hour) => {
                    const count = typeof item.clear === "bigint" ? Number(item.clear) : 0;
                    const maxCount = Math.max(
                      ...commute.peakHoursDistribution!.map((i) =>
                        typeof i.clear === "bigint" ? Number(i.clear) : 0
                      )
                    );
                    const intensity = maxCount > 0 ? count / maxCount : 0;
                    const isPeak = intensity > 0.7;
                    return (
                      <div
                        key={hour}
                        className="text-center group cursor-pointer"
                        title={`${String(hour).padStart(2, "0")}:00 - ${count} commutes`}
                      >
                        <div
                          className={`h-16 rounded-md mb-1 transition-all duration-300 ${
                            isPeak ? "ring-2 ring-chart-1" : ""
                          } group-hover:scale-105`}
                          style={{
                            backgroundColor: `hsl(var(--chart-1) / ${Math.max(0.2, intensity)})`,
                            border: `1px solid hsl(var(--chart-1) / ${intensity * 0.5})`,
                          }}
                        />
                        <span
                          className={`text-xs font-medium ${
                            isPeak ? "text-chart-1" : "text-muted-foreground"
                          }`}
                        >
                          {String(hour).padStart(2, "0")}
                        </span>
                        {count > 0 && (
                          <div className="text-xs text-muted-foreground mt-0.5">{count}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            </div>
          );
        })()}

        {!commute.totalCommutes || commute.totalCommutes === BigInt(0) ? (
          <div className="bg-card p-6 rounded-lg border border-border text-center">
            <p className="text-muted-foreground mb-4">
              No data available yet. Submit your first commute to see statistics.
            </p>
            <Link
              href="/submit"
              className="inline-block px-6 py-3 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition"
            >
              Submit Commute
            </Link>
          </div>
        ) : (
          (!commute.modeDistribution || commute.modeDistribution.length === 0) &&
          (!commute.peakHoursDistribution || commute.peakHoursDistribution.length === 0) && (
            <div className="bg-card p-6 rounded-lg border border-border text-center">
              <p className="text-muted-foreground mb-4">
                Statistics are loading. If this message persists, click "Refresh Stats" to reload the data.
              </p>
              <button
                onClick={commute.refreshStats}
                disabled={commute.isRefreshing || !commute.canRefresh}
                className="px-6 py-3 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition disabled:opacity-50"
              >
                {commute.isRefreshing ? "Refreshing..." : "Refresh Stats"}
              </button>
            </div>
          )
        )}
      </div>
    </main>
  );
}
