import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Store, ShoppingCart, Package, LogOut } from "lucide-react";
import { useCart } from "@/contexts/cart-context";
import { useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetMeQueryKey } from "@workspace/api-client-react";

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { totalItems } = useCart();
  const logout = useLogout();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.setQueryData(getGetMeQueryKey(), { authenticated: false });
      }
    });
  };

  return (
    <div className="flex flex-col min-h-[100dvh] bg-background md:bg-muted/30">
      {/* Desktop Header */}
      <header className="hidden md:flex h-16 items-center px-6 border-b bg-card shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-2 text-primary font-bold text-xl">
          <Store className="w-6 h-6" />
          <span>Apna Store</span>
        </div>
        <nav className="ml-10 flex gap-6 flex-1">
          <Link href="/shop" className={`text-sm font-medium ${location === "/shop" ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>Shop</Link>
          <Link href="/orders" className={`text-sm font-medium ${location.startsWith("/orders") ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>My Orders</Link>
        </nav>
        <div className="flex items-center gap-4">
          <Link href="/cart" className="relative p-2 text-muted-foreground hover:text-foreground">
            <ShoppingCart className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute top-0 right-0 bg-primary text-primary-foreground w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold">
                {totalItems}
              </span>
            )}
          </Link>
          <button onClick={handleLogout} className="p-2 text-muted-foreground hover:text-foreground">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto pb-20 md:pb-8 md:pt-6 px-4 md:px-6">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-card border-t flex items-center justify-around z-50 px-2 safe-area-bottom">
        <Link href="/shop" className={`flex flex-col items-center gap-1 p-2 ${location === "/shop" ? "text-primary" : "text-muted-foreground"}`}>
          <Store className="w-5 h-5" />
          <span className="text-[10px] font-medium">Shop</span>
        </Link>
        
        <Link href="/cart" className={`flex flex-col items-center gap-1 p-2 relative ${location === "/cart" ? "text-primary" : "text-muted-foreground"}`}>
          <ShoppingCart className="w-5 h-5" />
          <span className="text-[10px] font-medium">Cart</span>
          {totalItems > 0 && (
            <span className="absolute top-1 right-2 bg-primary text-primary-foreground w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold">
              {totalItems}
            </span>
          )}
        </Link>

        <Link href="/orders" className={`flex flex-col items-center gap-1 p-2 ${location.startsWith("/orders") ? "text-primary" : "text-muted-foreground"}`}>
          <Package className="w-5 h-5" />
          <span className="text-[10px] font-medium">Orders</span>
        </Link>

        <button
          onClick={handleLogout}
          disabled={logout.isPending}
          className="flex flex-col items-center gap-1 p-2 text-muted-foreground hover:text-destructive"
          data-testid="button-logout-mobile"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-[10px] font-medium">Logout</span>
        </button>
      </nav>
    </div>
  );
}
