import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetAdminStats, useGetPurchaseList } from "@workspace/api-client-react";
import { formatPKR } from "@/lib/format";
import { Package, Users, DollarSign, ListOrdered } from "lucide-react";

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useGetAdminStats();
  const { data: purchaseList, isLoading: listLoading } = useGetPurchaseList();

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of store activity</p>
        </div>

        {statsLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1,2,3,4].map(i => <div key={i} className="h-32 bg-card rounded-xl animate-pulse border"></div>)}
          </div>
        ) : stats && (
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <StatCard 
              title="Today's Sales" 
              value={formatPKR(stats.todaySales)} 
              icon={DollarSign} 
              color="text-green-500" 
            />
            <StatCard 
              title="Pending Orders" 
              value={stats.pendingOrdersCount.toString()} 
              icon={ListOrdered} 
              color="text-yellow-500" 
            />
            <StatCard 
              title="Total Customers" 
              value={stats.totalCustomers.toString()} 
              icon={Users} 
              color="text-blue-500" 
            />
            <StatCard 
              title="Products" 
              value={stats.totalProducts.toString()} 
              icon={Package} 
              color="text-primary" 
            />
          </div>
        )}

        <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
          <div className="p-6 border-b bg-muted/20">
            <h2 className="text-lg font-bold">Purchase List</h2>
            <p className="text-sm text-muted-foreground">Aggregated items needed to fulfill pending & purchased orders.</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                <tr>
                  <th className="px-6 py-4 font-semibold">Product Name</th>
                  <th className="px-6 py-4 font-semibold text-right">Total Qty Required</th>
                  <th className="px-6 py-4 font-semibold text-right">Total Value</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {listLoading ? (
                  <tr><td colSpan={3} className="px-6 py-8 text-center text-muted-foreground">Loading...</td></tr>
                ) : purchaseList?.length === 0 ? (
                  <tr><td colSpan={3} className="px-6 py-8 text-center text-muted-foreground">No active items in pipeline.</td></tr>
                ) : (
                  purchaseList?.map((item, i) => (
                    <tr key={i} className="hover:bg-muted/30">
                      <td className="px-6 py-4 font-medium">{item.productName}</td>
                      <td className="px-6 py-4 text-right font-bold text-primary">{item.totalQuantity}</td>
                      <td className="px-6 py-4 text-right">{formatPKR(item.totalValue)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

function StatCard({ title, value, icon: Icon, color }: { title: string, value: string, icon: any, color: string }) {
  return (
    <div className="bg-card border rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm font-medium text-muted-foreground">{title}</div>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <div className="text-2xl md:text-3xl font-bold">{value}</div>
    </div>
  );
}
