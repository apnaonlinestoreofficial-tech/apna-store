import { useState, useMemo } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetOrders } from "@workspace/api-client-react";
import { ShoppingBasket, Printer, RotateCcw, PackageX, Bluetooth, BluetoothOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface AggregatedItem {
  name: string;
  totalQty: number;
}

// ESC/POS commands for 58mm thermal printer
function buildEscPos(items: AggregatedItem[], pendingCount: number): Uint8Array {
  const ESC = 0x1b;
  const GS = 0x1d;
  const LF = 0x0a;

  const encode = (text: string) => new TextEncoder().encode(text);

  const chunks: Uint8Array[] = [];
  const add = (bytes: number[] | Uint8Array) =>
    chunks.push(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));

  add([ESC, 0x40]);                    // Initialize printer
  add([ESC, 0x61, 0x01]);             // Center align
  add([GS, 0x21, 0x11]);             // Double size
  add(encode("Apna Store\n"));
  add([GS, 0x21, 0x00]);             // Normal size
  add(encode("Khareedari List\n"));
  add(encode("================================\n"));
  add([ESC, 0x61, 0x00]);            // Left align
  add(encode(`Pending Orders: ${pendingCount}\n`));

  const now = new Date();
  add(encode(`Date: ${now.toLocaleDateString("en-PK")}\n`));
  add(encode("================================\n"));
  add([ESC, 0x45, 0x01]);            // Bold on
  add(encode("Item Name           Qty\n"));
  add([ESC, 0x45, 0x00]);            // Bold off
  add(encode("--------------------------------\n"));

  for (const item of items) {
    const namePad = item.name.substring(0, 18).padEnd(20);
    const qty = String(item.totalQty).padStart(3);
    add(encode(`${namePad}${qty}\n`));
  }

  add(encode("================================\n"));
  add(encode(`Total Items: ${items.length}\n`));
  add(encode("\n\n\n"));             // Feed lines
  add([ESC, 0x64, 0x03]);           // Feed 3 lines
  add([0x1d, 0x56, 0x42, 0x00]);   // Cut paper

  const total = chunks.reduce((s, c) => s + c.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) { result.set(c, offset); offset += c.length; }
  return result;
}

export default function AdminPurchaseList() {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [btDevice, setBtDevice] = useState<BluetoothDevice | null>(null);
  const [btConnecting, setBtConnecting] = useState(false);
  const { toast } = useToast();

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
        name: orders.flatMap((o) => o.items).find((i) => i.name.trim().toLowerCase() === key)!.name,
        totalQty,
      }))
      .sort((a, b) => b.totalQty - a.totalQty);
  }, [orders]);

  const toggle = (name: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  };

  const reset = () => setChecked(new Set());
  const handlePrint = () => window.print();

  // Bluetooth printer connect & print
  const connectBluetooth = async () => {
    if (!navigator.bluetooth) {
      toast({ title: "Bluetooth support نہیں", description: "Chrome browser استعمال کریں", variant: "destructive" });
      return;
    }
    setBtConnecting(true);
    try {
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["000018f0-0000-1000-8000-00805f9b34fb", "e7810a71-73ae-499d-8c15-faa9aef0c3f2"],
      });
      setBtDevice(device);
      toast({ title: "Printer connected!", description: device.name ?? "Bluetooth printer" });
    } catch (err: any) {
      if (err?.name !== "NotFoundError") {
        toast({ title: "Connect نہیں ہوا", description: String(err?.message ?? ""), variant: "destructive" });
      }
    } finally {
      setBtConnecting(false);
    }
  };

  const disconnectBluetooth = () => {
    btDevice?.gatt?.disconnect();
    setBtDevice(null);
    toast({ title: "Printer disconnected" });
  };

  const printBluetooth = async () => {
    if (!btDevice) { toast({ title: "Printer connect کریں پہلے", variant: "destructive" }); return; }
    try {
      const server = await btDevice.gatt!.connect();
      // Try common thermal printer service UUIDs
      const serviceUuids = [
        "000018f0-0000-1000-8000-00805f9b34fb",
        "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
        "49535343-fe7d-4ae5-8fa9-9fafd205e455",
      ];
      let characteristic: BluetoothRemoteGATTCharacteristic | null = null;
      for (const svcUuid of serviceUuids) {
        try {
          const service = await server.getPrimaryService(svcUuid);
          const chars = await service.getCharacteristics();
          characteristic = chars.find(c => c.properties.write || c.properties.writeWithoutResponse) ?? null;
          if (characteristic) break;
        } catch { continue; }
      }

      if (!characteristic) {
        toast({ title: "Printer characteristic نہیں ملی", description: "Printer model check کریں", variant: "destructive" });
        return;
      }

      const data = buildEscPos(aggregated, orders?.length ?? 0);
      const chunkSize = 512;
      for (let i = 0; i < data.length; i += chunkSize) {
        const chunk = data.slice(i, i + chunkSize);
        if (characteristic.properties.writeWithoutResponse) {
          await characteristic.writeValueWithoutResponse(chunk);
        } else {
          await characteristic.writeValue(chunk);
        }
      }
      toast({ title: "✅ Print ہو گیا!" });
    } catch (err: any) {
      toast({ title: "Print failed", description: String(err?.message ?? ""), variant: "destructive" });
    }
  };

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
            <p className="text-muted-foreground text-sm mt-1">تمام pending آرڈرز کے آئٹمز کا مجموعہ</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button variant="outline" size="sm" onClick={reset} disabled={checkedCount === 0} className="gap-1.5">
              <RotateCcw className="w-4 h-4" /> Reset
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} disabled={aggregated.length === 0} className="gap-1.5">
              <Printer className="w-4 h-4" /> Print
            </Button>
            {btDevice ? (
              <div className="flex gap-2">
                <Button size="sm" onClick={printBluetooth} disabled={aggregated.length === 0}
                  className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white">
                  <Bluetooth className="w-4 h-4" /> BT Print
                </Button>
                <Button size="sm" variant="outline" onClick={disconnectBluetooth} className="gap-1.5 text-muted-foreground">
                  <BluetoothOff className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="outline" onClick={connectBluetooth} disabled={btConnecting}
                className="gap-1.5 border-blue-500 text-blue-600 hover:bg-blue-50">
                <Bluetooth className="w-4 h-4" />
                {btConnecting ? "Connecting..." : "Printer Connect"}
              </Button>
            )}
          </div>
        </div>

        {/* BT status */}
        {btDevice && (
          <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700 print:hidden">
            <Bluetooth className="w-4 h-4 shrink-0" />
            <span>Connected: <strong>{btDevice.name ?? "Bluetooth Printer"}</strong></span>
          </div>
        )}

        {/* Summary */}
        {!isLoading && aggregated.length > 0 && (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-card border rounded-xl p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-primary">{orders?.length ?? 0}</div>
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
              <div className="bg-green-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${totalCount > 0 ? (checkedCount / totalCount) * 100 : 0}%` }} />
            </div>
          </div>
        )}

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-14 bg-card animate-pulse rounded-xl border" />)}
          </div>
        ) : aggregated.length === 0 ? (
          <div className="py-16 text-center bg-card rounded-xl border shadow-sm">
            <PackageX className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
            <p className="font-semibold text-muted-foreground">کوئی pending آرڈر نہیں</p>
            <p className="text-sm text-muted-foreground mt-1">جب نئے آرڈر آئیں گے تو یہاں لسٹ نظر آئے گی۔</p>
          </div>
        ) : (
          <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
            <div className="grid grid-cols-[2rem_1fr_5rem] items-center gap-3 px-4 py-2.5 bg-muted/50 border-b text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              <span className="print:hidden"></span>
              <span>Product Name</span>
              <span className="text-center">Qty</span>
            </div>
            <div className="divide-y">
              {aggregated.map((item, idx) => {
                const isDone = checked.has(item.name);
                return (
                  <label key={item.name}
                    className={`grid grid-cols-[2rem_1fr_5rem] items-center gap-3 px-4 py-3.5 cursor-pointer transition-colors select-none ${isDone ? "bg-green-50 text-muted-foreground" : idx % 2 === 0 ? "bg-card" : "bg-muted/20"} hover:bg-primary/5`}>
                    <input type="checkbox" checked={isDone} onChange={() => toggle(item.name)}
                      className="w-4 h-4 accent-primary cursor-pointer print:hidden" />
                    <span className={`font-medium text-sm ${isDone ? "line-through opacity-60" : ""}`}>
                      {item.name}
                    </span>
                    <span className={`text-center font-bold text-base ${isDone ? "opacity-40" : "text-primary"}`}>
                      {item.totalQty}
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="px-4 py-3 bg-muted/30 border-t flex justify-between items-center text-sm font-semibold">
              <span className="text-muted-foreground">{checkedCount} / {totalCount} خریدے گئے</span>
              {checkedCount === totalCount && totalCount > 0 && (
                <span className="text-green-600 font-bold">✓ سب خرید لیا!</span>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
