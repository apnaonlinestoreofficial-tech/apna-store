import { useState } from "react";
import { useLocation } from "wouter";
import { AppLayout } from "@/components/layout/app-layout";
import { useCart } from "@/contexts/cart-context";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Plus, Minus, Trash2, ArrowRight } from "lucide-react";
import { useCreateOrder, getGetMyOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, totalValue } = useCart();
  const [location, setLocation] = useLocation();
  const createOrder = useCreateOrder();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleCheckout = () => {
    if (items.length === 0) return;
    
    createOrder.mutate({
      data: {
        items: items.map(item => ({
          productId: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        }))
      }
    }, {
      onSuccess: () => {
        clearCart();
        queryClient.invalidateQueries({ queryKey: getGetMyOrdersQueryKey() });
        toast({ title: "Order placed!", description: "Your order has been submitted successfully." });
        setLocation("/orders");
      },
      onError: () => {
        toast({ title: "Failed to place order", description: "Please try again.", variant: "destructive" });
      }
    });
  };

  if (items.length === 0) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-4">
          <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
          <p className="text-muted-foreground mb-8 max-w-sm">Looks like you haven't added any items to your order yet.</p>
          <Button onClick={() => setLocation("/shop")} size="lg" className="w-full sm:w-auto min-w-[200px]">
            Browse Catalog
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 pt-4 pb-24">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Review Order</h1>
          <p className="text-muted-foreground text-sm mt-1">{items.length} {items.length === 1 ? 'item' : 'items'} in your cart</p>
        </div>

        <div className="space-y-3">
          {items.map(item => (
            <div key={item.id} className="bg-card border rounded-xl p-3 flex gap-4">
              <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center shrink-0">
                {item.imagePath ? (
                  <img src={item.imagePath} alt={item.name} className="object-contain w-full h-full mix-blend-multiply p-2" />
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground/30"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
                )}
              </div>
              <div className="flex-1 flex flex-col justify-between py-1">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-semibold text-sm leading-tight">{item.name}</h3>
                  <button onClick={() => removeItem(item.id)} className="text-muted-foreground hover:text-destructive shrink-0">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="text-primary font-bold text-sm">{formatPKR(item.price)}</div>
                
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center bg-secondary/50 rounded-lg p-0.5 border border-primary/20 w-fit">
                    <button 
                      className="w-7 h-7 flex items-center justify-center text-primary bg-background rounded shadow-sm"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      <Minus size={14} />
                    </button>
                    <span className="font-bold text-sm w-8 text-center">{item.quantity}</span>
                    <button 
                      className="w-7 h-7 flex items-center justify-center text-primary bg-background rounded shadow-sm"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-right flex-1">
                    {formatPKR(item.price * item.quantity)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-card border rounded-xl p-5 space-y-4 shadow-sm sticky bottom-20 md:bottom-auto">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium">{formatPKR(totalValue)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Delivery</span>
            <span className="font-medium text-green-600">Free</span>
          </div>
          <div className="border-t pt-4 flex justify-between items-center">
            <span className="font-bold text-lg">Total Amount</span>
            <span className="font-bold text-2xl text-primary">{formatPKR(totalValue)}</span>
          </div>
          
          <Button 
            className="w-full h-14 text-lg font-bold mt-2" 
            onClick={handleCheckout}
            disabled={createOrder.isPending}
          >
            {createOrder.isPending ? "Placing Order..." : "Place Order"}
            <ArrowRight className="ml-2 w-5 h-5" />
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
