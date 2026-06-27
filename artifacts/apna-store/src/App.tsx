import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGetMe } from "@workspace/api-client-react";
import { CartProvider } from "@/contexts/cart-context";

import AuthPage from "@/pages/auth";
import ShopPage from "@/pages/shop";
import CartPage from "@/pages/cart";
import OrdersPage from "@/pages/orders";
import OrderDetailPage from "@/pages/order-detail";

import AdminLoginPage from "@/pages/admin-login";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminOrders from "@/pages/admin/orders";
import AdminProducts from "@/pages/admin/products";
import AdminCustomers from "@/pages/admin/customers";
import AdminPurchaseList from "@/pages/admin/purchase-list";

import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, adminOnly = false }: { component: React.ElementType, adminOnly?: boolean }) {
  const { data: session, isLoading } = useGetMe();

  if (isLoading) return <div className="min-h-[100dvh] flex items-center justify-center">Loading...</div>;

  if (!session?.authenticated) {
    return <Redirect to="/" />;
  }

  if (adminOnly && !session.isAdmin) {
    return <Redirect to="/shop" />;
  }

  return <Component />;
}

function Router() {
  const { data: session, isLoading } = useGetMe();

  if (isLoading) return <div className="min-h-[100dvh] flex items-center justify-center">Loading...</div>;

  return (
    <Switch>
      <Route path="/">
        {session?.authenticated ? (
          <Redirect to={session.isAdmin ? "/admin" : "/shop"} />
        ) : (
          <AuthPage />
        )}
      </Route>

      {/* Admin Login — separate hidden page */}
      <Route path="/admin-login">
        {session?.authenticated && session.isAdmin ? (
          <Redirect to="/admin" />
        ) : (
          <AdminLoginPage />
        )}
      </Route>

      {/* Customer Routes */}
      <Route path="/shop">
        <ProtectedRoute component={ShopPage} />
      </Route>
      <Route path="/cart">
        <ProtectedRoute component={CartPage} />
      </Route>
      <Route path="/orders">
        <ProtectedRoute component={OrdersPage} />
      </Route>
      <Route path="/orders/:id">
        <ProtectedRoute component={OrderDetailPage} />
      </Route>

      {/* Admin Routes */}
      <Route path="/admin">
        <ProtectedRoute component={AdminDashboard} adminOnly />
      </Route>
      <Route path="/admin/orders">
        <ProtectedRoute component={AdminOrders} adminOnly />
      </Route>
      <Route path="/admin/products">
        <ProtectedRoute component={AdminProducts} adminOnly />
      </Route>
      <Route path="/admin/customers">
        <ProtectedRoute component={AdminCustomers} adminOnly />
      </Route>
      <Route path="/admin/purchase-list">
        <ProtectedRoute component={AdminPurchaseList} adminOnly />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <CartProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </CartProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
