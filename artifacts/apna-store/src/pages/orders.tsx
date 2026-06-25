import { AppLayout } from "@/components/layout/app-layout";
import { useGetMyOrders, useCancelOrder, getGetMyOrdersQueryKey } from "@workspace/api-client-react";
import { formatPKR, formatDate } from "@/lib/format";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Package, ChevronRight, XCircle } from "lucide-react";
import { OrderStatus } from "@workspace/api-client-react/src/generated/api.schemas";

export function getStatusBadge(status: OrderStatus) {
  switch(status) {
    case 'pending': return <span className="px-2 py-0.5 rounded text-xs font-bold bg-yellow-100 text-yellow-800 border border-yellow-200">Pending</span>;
    case 'purchased': return <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">Purchased</span>;
    case 'delivered': return <span className="px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-800 border border-green-200">Delivered</span>;
    case 'cancelled': return <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800 border border-red-200">Cancelled</span>;
    default: return null;
  }
}

export default function OrdersPage() {
  const { data: orders, isLoading } = useGetMyOrders();
  const cancelOrder = useCancelOrder();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleCancel = (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    if (confirm("Are you sure you want to cancel this order?")) {
      cancelOrder.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMyOrdersQueryKey() });
          toast({ title: "Order cancelled" });
        }
      });
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6 pt-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Order History</h1>
          <p className="text-muted-foreground text-sm mt-1">Track your deliveries and past orders.</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-32 bg-card animate-pulse rounded-xl border"></div>)}
          </div>
        ) : orders?.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-4">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
              <Package className="w-10 h-10 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-bold mb-2">No orders yet</h2>
            <p className="text-muted-foreground mb-6">You haven't placed any orders.</p>
            <Link href="/shop" className="inline-flex items-center justify-center h-10 px-8 rounded-md bg-primary text-primary-foreground font-medium">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders?.map(order => (
              <Link key={order.id} href={`/orders/${order.id}`} className="block bg-card border rounded-xl p-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="text-sm text-muted-foreground mb-1">Order #{order.id}</div>
                    <div className="font-bold text-lg">{formatPKR(order.total)}</div>
                  </div>
                  {getStatusBadge(order.status)}
                </div>
                
                <div className="flex items-center text-sm text-muted-foreground mb-4">
                  <span className="truncate">{order.items.length} items</span>
                  <span className="mx-2">•</span>
                  <span>{formatDate(order.orderDate)}</span>
                </div>

                <div className="flex justify-between items-center pt-3 border-t">
                  {order.status === 'pending' ? (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-8 text-destructive hover:text-destructive hover:bg-destructive/10 -ml-2"
                      onClick={(e) => handleCancel(e, order.id)}
                      disabled={cancelOrder.isPending}
                    >
                      <XCircle className="w-4 h-4 mr-1.5" />
                      Cancel
                    </Button>
                  ) : <div></div>}
                  <div className="text-primary text-sm font-medium flex items-center ml-auto">
                    View Details <ChevronRight className="w-4 h-4 ml-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
