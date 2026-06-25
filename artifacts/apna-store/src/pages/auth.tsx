import { useState } from "react";
import { useLogin, useRegister } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetMeQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Store } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [phone, setPhone] = useState("92");
  const [shopName, setShopName] = useState("");
  
  const login = useLogin();
  const register = useRegister();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (phone.length < 12) {
      toast({ title: "Invalid Phone", description: "Phone number must be at least 12 characters (e.g. 923001234567)", variant: "destructive" });
      return;
    }

    if (isLogin) {
      login.mutate({ data: { phone, shopName } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        },
        onError: () => {
          toast({ title: "Login Failed", description: "Check your shop name and phone number.", variant: "destructive" });
        }
      });
    } else {
      if (!shopName) {
        toast({ title: "Shop Name Required", description: "Please enter your shop name.", variant: "destructive" });
        return;
      }
      register.mutate({ data: { phone, shopName } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          toast({ title: "Registered Successfully", description: "Welcome to Apna Store!" });
        },
        onError: () => {
          toast({ title: "Registration Failed", description: "Phone number might already be in use.", variant: "destructive" });
        }
      });
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col justify-center items-center p-4 bg-background">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-4 shadow-lg text-primary-foreground">
            <Store size={32} />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Apna Store</h1>
          <p className="text-muted-foreground mt-2 text-center">Your trusted wholesale partner.</p>
        </div>

        <div className="bg-card border shadow-sm rounded-xl p-6">
          <h2 className="text-xl font-semibold mb-6">
            {isLogin ? "Login to your account" : "Register new shop"}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="shopName">Shop Name</Label>
              <Input 
                id="shopName"
                placeholder="e.g. Bismillah General Store" 
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input 
                id="phone"
                placeholder="923001234567" 
                value={phone}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  if (!val.startsWith('92') && val.length > 0) {
                    setPhone('92' + val);
                  } else {
                    setPhone(val);
                  }
                }}
                required
              />
              <p className="text-xs text-muted-foreground">Start with 92 (e.g. 923001234567)</p>
            </div>

            <Button 
              type="submit" 
              className="w-full mt-6 h-12 text-base"
              disabled={login.isPending || register.isPending}
            >
              {isLogin ? "Login" : "Register"}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">
              {isLogin ? "Don't have an account?" : "Already have an account?"}
            </span>{" "}
            <button 
              type="button"
              className="text-primary font-semibold hover:underline"
              onClick={() => setIsLogin(!isLogin)}
            >
              {isLogin ? "Register here" : "Login here"}
            </button>
          </div>
          
          {/* Admin hint */}
          <div className="mt-8 pt-4 border-t text-center text-xs text-muted-foreground">
            Admin access: <br/>Shop: admin | Phone: 923001234567
          </div>
        </div>
      </div>
    </div>
  );
}
