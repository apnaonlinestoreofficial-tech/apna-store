import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { useGetProducts, useGetCategories, getGetProductsQueryKey } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, Minus, ShoppingCart } from "lucide-react";
import { useCart } from "@/contexts/cart-context";
import { formatPKR } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { Product } from "@workspace/api-client-react/src/generated/api.schemas";

export default function ShopPage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  
  const { data: categories } = useGetCategories();
  const { data: products, isLoading } = useGetProducts({ 
    search: search || undefined, 
    category: selectedCategory,
    available: true
  }, { query: { queryKey: getGetProductsQueryKey({ search: search || undefined, category: selectedCategory, available: true }) }});

  return (
    <AppLayout>
      <div className="space-y-6 pt-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Wholesale Catalog</h1>
          <p className="text-muted-foreground text-sm mt-1">Browse and order items for your shop.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search products..." 
              className="pl-9 h-11 bg-card"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 -mb-2 sm:pb-0 sm:mb-0 snap-x">
            <Button 
              variant={!selectedCategory ? "default" : "outline"}
              onClick={() => setSelectedCategory(undefined)}
              className="shrink-0 snap-start"
            >
              All
            </Button>
            {categories?.map(c => (
              <Button
                key={c}
                variant={selectedCategory === c ? "default" : "outline"}
                onClick={() => setSelectedCategory(c)}
                className="shrink-0 snap-start bg-card"
              >
                {c}
              </Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="h-64 bg-card animate-pulse rounded-xl border"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {products?.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
            {products?.length === 0 && (
              <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-xl border">
                No products found.
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function ProductCard({ product }: { product: Product }) {
  const { items, addItem, updateQuantity, removeItem } = useCart();
  const { toast } = useToast();
  
  const cartItem = items.find(i => i.id === product.id);
  const qty = cartItem?.quantity || 0;

  const handleAdd = () => {
    addItem(product);
    toast({ title: "Added to cart", description: `${product.name} added.`, duration: 2000 });
  };

  return (
    <div className="bg-card border rounded-xl overflow-hidden flex flex-col relative shadow-sm">
      <div className="aspect-square bg-muted relative p-4 flex items-center justify-center">
        {product.imagePath ? (
          <img src={product.imagePath} alt={product.name} className="object-contain w-full h-full mix-blend-multiply" />
        ) : (
          <PackagePlaceholder />
        )}
      </div>
      <div className="p-3 flex-1 flex flex-col">
        <div className="text-xs text-muted-foreground mb-1 font-medium">{product.category}</div>
        <h3 className="font-semibold text-sm leading-tight flex-1 line-clamp-2 mb-2">{product.name}</h3>
        <div className="font-bold text-primary mb-3">{formatPKR(product.price)}</div>
        
        {qty > 0 ? (
          <div className="flex items-center justify-between bg-secondary/50 rounded-lg p-1 border border-primary/20">
            <button 
              className="w-8 h-8 flex items-center justify-center text-primary bg-background rounded-md shadow-sm"
              onClick={() => updateQuantity(product.id, qty - 1)}
            >
              <Minus size={16} />
            </button>
            <span className="font-bold text-sm w-8 text-center">{qty}</span>
            <button 
              className="w-8 h-8 flex items-center justify-center text-primary bg-background rounded-md shadow-sm"
              onClick={() => updateQuantity(product.id, qty + 1)}
            >
              <Plus size={16} />
            </button>
          </div>
        ) : (
          <Button onClick={handleAdd} size="sm" className="w-full h-10 gap-2 font-bold text-xs">
            <ShoppingCart size={16} /> ADD
          </Button>
        )}
      </div>
    </div>
  );
}

function PackagePlaceholder() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground/30">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path>
      <path d="m3.3 7 8.7 5 8.7-5"></path>
      <path d="M12 22V12"></path>
    </svg>
  );
}
