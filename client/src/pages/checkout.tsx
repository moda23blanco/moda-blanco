import { Layout } from "@/components/layout";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { formatNaira } from "@/lib/format";

export default function CheckoutPage() {
  const { cart } = useCart();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.orders.create.path, {
        method: api.orders.create.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Order creation failed");
      return api.orders.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.cart.get.path] });
      toast({ title: "Order Placed!", description: "Thank you for your purchase." });
      setLocation("/account");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to place order", variant: "destructive" });
    }
  });

  const subtotal = cart.reduce((acc, item) => acc + (Number(item.product.price) * item.quantity), 0);
  const shipping = subtotal > 100000 ? 0 : 5000;
  const total = subtotal + shipping;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-2xl text-center">
        <h1 className="font-display font-bold text-3xl mb-4">Checkout</h1>
        <p className="text-muted-foreground mb-8">
          Review your order and confirm payment.
        </p>
        
        <div className="bg-card border rounded-xl p-8 shadow-sm">
          <h2 className="font-semibold text-xl mb-6">Order Review</h2>
          <div className="space-y-4 mb-8 text-left">
            {cart.map(item => (
              <div key={item.id} className="flex justify-between">
                <span>{item.quantity}x {item.product.name}</span>
                <span data-testid={`text-checkout-item-${item.id}`}>{formatNaira(Number(item.product.price) * item.quantity)}</span>
              </div>
            ))}
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Shipping</span>
              <span>{shipping === 0 ? "Free" : formatNaira(shipping)}</span>
            </div>
            <div className="border-t pt-4 font-bold flex justify-between text-lg">
              <span>Total</span>
              <span data-testid="text-checkout-total">{formatNaira(total)}</span>
            </div>
          </div>

          <Button 
            size="lg" 
            className="w-full" 
            onClick={() => createOrderMutation.mutate()}
            disabled={createOrderMutation.isPending || cart.length === 0}
            data-testid="button-place-order"
          >
            {createOrderMutation.isPending ? "Processing..." : "Place Order"}
          </Button>
        </div>
      </div>
    </Layout>
  );
}
