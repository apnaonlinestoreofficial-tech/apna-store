import { AppLayout } from "@/components/layout/app-layout";
import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { formatPKR, formatDate } from "@/lib/format";
import { useParams, Link } from "wouter";
import { ArrowLeft, Package } from "lucide-react";
import { getStatusBadge } from "./orders";

export default function OrderDetailPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const { data: order, isLoading } = useGetOrder(orderId, { query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) }});

  if (isLoading) {
    return <AppLayout><div className="pt-8 text-center animate-pulse">Loading order details...</div></AppLayout>;
  }

  if (!order) {
    return <AppLayout><div className="pt-8 text-center">Order not found</div></AppLayout>;
  }

  return (
    <AppLayout>
      <div className="space-y-6 pt-4 pb-20">
        <div className="flex items-center gap-3">
          <Link href="/orders" className="p-2 -ml-2 rounded-full hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-xl font-bold">Order #{order.id}</h1>
          <div className="ml-auto">{getStatusBadge(order.status)}</div>
        </div>

        <div className="bg-card border rounded-xl p-4 space-y-3 text-sm">
          <div className="flex justify-between py-1 border-b">
            <span className="text-muted-foreground">Order Date</span>
            <span className="font-medium">{formatDate(order.orderDate)}</span>
          </div>
          <div className="flex justify-between py-1 border-b">
            <span className="text-muted-foreground">Delivery Date</span>
            <span className="font-medium">{order.deliveryDate ? formatDate(order.deliveryDate) : 'Pending'}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-muted-foreground">Shop</span>
            <span className="font-medium">{order.shopName}</span>
          </div>
        </div>

        <div>
          <h3 className="font-bold text-lg mb-3">Items ({order.items.length})</h3>
          <div className="bg-card border rounded-xl overflow-hidden">
            {order.items.map((item, i) => (
              <div key={i} className={`p-4 flex justify-between gap-4 ${i !== order.items.length - 1 ? 'border-b' : ''}`}>
                <div className="flex-1">
                  <div className="font-semibold text-sm">{item.name}</div>
                  <div className="text-muted-foreground text-xs mt-1">
                    {formatPKR(item.price)} × {item.quantity}
                  </div>
                </div>
                <div className="font-bold text-sm whitespace-nowrap">
                  {formatPKR(item.price * item.quantity)}
                </div>
              </div>
            ))}
            <div className="bg-muted/30 p-4 border-t flex justify-between items-center">
              <span className="font-bold">Total</span>
              <span className="font-bold text-xl text-primary">{formatPKR(order.total)}</span>
            </div>
          </div>
        </div>
        
        {/* Support Section */}
        <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 flex items-start gap-4">
          <Package className="text-primary mt-1 w-6 h-6 shrink-0" />
          <div>
            <h4 className="font-bold text-primary mb-1">Need help with this order?</h4>
            <p className="text-sm text-primary/80 mb-3">Contact your supplier directly via WhatsApp for any issues.</p>
            <a 
              href="https://wa.me/923405914950" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center justify-center px-4 py-2 bg-green-500 text-white rounded-md text-sm font-bold shadow-sm"
            >
              Contact Supplier
            </a>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
