import { useState } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetOrders, useUpdateOrderStatus, getGetOrdersQueryKey } from "@workspace/api-client-react";
import { formatPKR, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getStatusBadge } from "../orders";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { OrderStatus, GetOrdersStatus } from "@workspace/api-client-react/src/generated/api.schemas";
import { MessageCircle } from "lucide-react";

export default function AdminOrders() {
  const [filter, setFilter] = useState<GetOrdersStatus | 'all'>('all');
  
  const { data: orders, isLoading } = useGetOrders(
    { status: filter === 'all' ? undefined : filter },
    { query: { queryKey: getGetOrdersQueryKey({ status: filter === 'all' ? undefined : filter }) }}
  );

  const updateStatus = useUpdateOrderStatus();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleStatusChange = (id: number, newStatus: OrderStatus) => {
    updateStatus.mutate({ id, data: { status: newStatus as any } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetOrdersQueryKey() });
        toast({ title: "Status updated" });
      }
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Manage Orders</h1>
            <p className="text-muted-foreground text-sm mt-1">Update statuses and process deliveries.</p>
          </div>
          <div className="w-full sm:w-[200px]">
            <Select value={filter} onValueChange={(v: any) => setFilter(v)}>
              <SelectTrigger className="bg-card">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Orders</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="purchased">Purchased</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-40 bg-card animate-pulse rounded-xl border"></div>)}
            </div>
          ) : orders?.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground bg-card rounded-xl border">
              No orders found matching the filter.
            </div>
          ) : (
            orders?.map(order => (
              <div key={order.id} className="bg-card border rounded-xl overflow-hidden shadow-sm">
                <div className="p-4 border-b bg-muted/10 flex flex-wrap justify-between items-start gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-bold text-lg">Order #{order.id}</span>
                      {getStatusBadge(order.status)}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {formatDate(order.orderDate)} • {order.items.length} items
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-xl text-primary">{formatPKR(order.total)}</div>
                  </div>
                </div>

                <div className="p-4 flex flex-col md:flex-row gap-6">
                  <div className="flex-1">
                    <div className="text-sm font-semibold mb-2 text-muted-foreground">Customer Details</div>
                    <div className="font-medium">{order.shopName}</div>
                    <div className="text-sm flex items-center gap-2 mt-1">
                      {order.phone}
                      <a href={`https://wa.me/${order.phone}`} target="_blank" rel="noreferrer" className="text-green-500 hover:bg-green-50 p-1 rounded">
                        <MessageCircle size={16} />
                      </a>
                    </div>
                  </div>
                  
                  <div className="flex-1">
                    <div className="text-sm font-semibold mb-2 text-muted-foreground">Order Items</div>
                    <div className="text-sm max-h-24 overflow-y-auto pr-2 space-y-1">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex justify-between border-b border-muted last:border-0 pb-1 last:pb-0">
                          <span className="truncate pr-2">{item.quantity}x {item.name}</span>
                          <span className="font-medium shrink-0">{formatPKR(item.price * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 md:max-w-[220px] flex flex-col gap-2 justify-end">
                    <div className="text-sm font-semibold mb-1 text-muted-foreground">Action</div>
                    {order.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button className="flex-1" size="sm" onClick={() => handleStatusChange(order.id, 'purchased')}>Mark Purchased</Button>
                        <Button variant="outline" size="sm" className="text-destructive hover:bg-destructive hover:text-white border-destructive/30" onClick={() => handleStatusChange(order.id, 'cancelled')}>Cancel</Button>
                      </div>
                    )}
                    {order.status === 'purchased' && (
                      <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" size="sm" onClick={() => handleStatusChange(order.id, 'delivered')}>Mark Delivered</Button>
                    )}
                    {(order.status === 'delivered' || order.status === 'cancelled') && (
                      <div className="text-sm text-center py-1.5 px-3 bg-muted rounded-md border font-medium">
                        Order is finalized
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
