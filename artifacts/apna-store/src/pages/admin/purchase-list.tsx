import { useState, useMemo } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetOrders } from "@workspace/api-client-react";
import { ShoppingBasket, Printer, RotateCcw, PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AggregatedItem {
  name: string;
  totalQty: number;
}

export default function AdminPurchaseList() {
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const { data: orders, isLoading } = useGetOrders({ status: "pending" });

  const aggregated = useMemo<AggregatedItem[]>(() => {
    if (!orders || orders.length === 0) return [];
    const map = new Map<string, number>();
    for (const order of orders) {
      for (const item of order.items) {
        const key = item.name.trim().toLowerCase();
        map.set(key, (map.get(key) ?? 0) + item.quantity);
      }
    }
    return Array.from(map.entries())
      .map(([key, totalQty]) => ({
        name: orders
          .flatMap((o) => o.items)
          .find((i) => i.name.trim().toLowerCase() === key)!.name,
        totalQty,
      }))
      .sort((a, b) => b.totalQty - a.totalQty);
  }, [orders]);

  const toggle = (name: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const reset = () => setChecked(new Set());

  const handlePrint = () => window.print();

  const checkedCount = checked.size;
  const totalCount = aggregated.length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <ShoppingBasket className="w-6 h-6 text-primary" />
              خریداری لسٹ
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              تمام pending آرڈرز کے آئٹمز کا مجموعہ
            </p>
          </div>
          <div className="flex gap-2 print:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={reset}
              disabled={checkedCount === 0}
              className="gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </Button>
            <Button
              size="sm"
              onClick={handlePrint}
              className="gap-1.5 bg-primary"
              disabled={aggregated.length === 0}
            >
              <Printer className="w-4 h-4" />
              Print
            </Button>
          </div>
        </div>

        {/* Summary */}
        {!isLoading && aggregated.length > 0 && (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-card border rounded-xl p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-primary">
                {orders?.length ?? 0}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Pending Orders</div>
            </div>
            <div className="bg-card border rounded-xl p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-primary">{totalCount}</div>
              <div className="text-xs text-muted-foreground mt-1">Total Items</div>
            </div>
            <div className="bg-card border rounded-xl p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-green-600">{checkedCount}</div>
              <div className="text-xs text-muted-foreground mt-1">Purchased</div>
            </div>
          </div>
        )}

        {/* Progress bar */}
        {totalCount > 0 && (
          <div className="print:hidden">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Progress</span>
              <span>{checkedCount}/{totalCount}</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${totalCount > 0 ? (checkedCount / totalCount) * 100 : 0}%` }}
              />
            </div>
          </div>
        )}

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 bg-card animate-pulse rounded-xl border" />
            ))}
          </div>
        ) : aggregated.length === 0 ? (
          <div className="py-16 text-center bg-card rounded-xl border shadow-sm">
            <PackageX className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
            <p className="font-semibold text-muted-foreground">کوئی pending آرڈر نہیں</p>
            <p className="text-sm text-muted-foreground mt-1">
              جب نئے آرڈر آئیں گے تو یہاں لسٹ نظر آئے گی۔
            </p>
          </div>
        ) : (
          <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
            {/* Table header */}
            <div className="grid grid-cols-[2rem_1fr_5rem] items-center gap-3 px-4 py-2.5 bg-muted/50 border-b text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              <span></span>
              <span>Product Name</span>
              <span className="text-center">Qty</span>
            </div>

            {/* Table rows */}
            <div className="divide-y">
              {aggregated.map((item, idx) => {
                const isDone = checked.has(item.name);
                return (
                  <label
                    key={item.name}
                    className={`grid grid-cols-[2rem_1fr_5rem] items-center gap-3 px-4 py-3.5 cursor-pointer transition-colors select-none ${
                      isDone
                        ? "bg-green-50 text-muted-foreground"
                        : idx % 2 === 0
                        ? "bg-card"
                        : "bg-muted/20"
                    } hover:bg-primary/5`}
                  >
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => toggle(item.name)}
                      className="w-4 h-4 accent-primary cursor-pointer"
                    />
                    <span
                      className={`font-medium text-sm ${
                        isDone ? "line-through opacity-60" : ""
                      }`}
                    >
                      {item.name}
                    </span>
                    <span
                      className={`text-center font-bold text-base ${
                        isDone ? "opacity-40" : "text-primary"
                      }`}
                    >
                      {item.totalQty}
                    </span>
                  </label>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-muted/30 border-t flex justify-between items-center text-sm font-semibold">
              <span className="text-muted-foreground">
                {checkedCount} / {totalCount} خریدے گئے
              </span>
              {checkedCount === totalCount && totalCount > 0 && (
                <span className="text-green-600 font-bold">✓ سب خرید لیا!</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          @page { margin: 1cm; }
        }
      `}</style>
    </AdminLayout>
  );
}
