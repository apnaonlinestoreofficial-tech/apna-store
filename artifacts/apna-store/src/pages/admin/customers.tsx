import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetCustomers } from "@workspace/api-client-react";
import { formatDate } from "@/lib/format";
import { MessageCircle, Store } from "lucide-react";

export default function AdminCustomers() {
  const { data: customers, isLoading } = useGetCustomers();

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Registered Customers</h1>
          <p className="text-muted-foreground text-sm mt-1">Shop owners using the platform.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            [1,2,3].map(i => <div key={i} className="h-32 bg-card animate-pulse rounded-xl border"></div>)
          ) : customers?.length === 0 ? (
            <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-xl border">
              No customers registered yet.
            </div>
          ) : (
            customers?.map(customer => (
              <div key={customer.id} className="bg-card border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg leading-tight">{customer.shopName}</h3>
                      <div className="text-xs text-muted-foreground mt-0.5">Joined {formatDate(customer.createdAt)}</div>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-dashed">
                  <div className="font-medium text-sm text-foreground">{customer.phone}</div>
                  <a 
                    href={`https://wa.me/${customer.phone}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-xs font-bold text-green-600 bg-green-50 px-3 py-1.5 rounded-md hover:bg-green-100 transition-colors"
                  >
                    <MessageCircle size={14} /> WhatsApp
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
