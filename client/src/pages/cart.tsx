import { Layout } from "@/components/layout";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { Separator } from "@/components/ui/separator";
import { formatNaira } from "@/lib/format";

export default function CartPage() {
  const { cart, isLoading, updateCartItem, removeFromCart } = useCart();

  const subtotal = cart.reduce((acc, item) => {
    return acc + (Number(item.product.price) * item.quantity);
  }, 0);

  const shipping = subtotal > 100000 ? 0 : 5000;
  const total = subtotal + shipping;

  if (isLoading) return <Layout><div className="pt-24 text-center">Loading cart...</div></Layout>;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        <h1 className="font-display font-bold text-3xl mb-8">Shopping Bag</h1>

        {cart.length === 0 ? (
          <div className="text-center py-24 bg-muted/20 rounded-xl">
            <h2 className="text-xl font-semibold mb-4">Your cart is empty</h2>
            <Link href="/products">
              <Button size="lg" data-testid="button-start-shopping">Start Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2 space-y-6">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-4 sm:gap-6 p-4 rounded-xl border bg-card" data-testid={`cart-item-${item.id}`}>
                  <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border bg-muted">
                    <img
                      src={item.product.imageUrl || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80"}
                      alt={item.product.name}
                      className="h-full w-full object-cover object-center"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex justify-between">
                      <div>
                        <h3 className="font-medium text-lg">
                          <Link href={`/products/${item.product.id}`}>{item.product.name}</Link>
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">{formatNaira(item.product.price)}</p>
                      </div>
                      <p className="font-semibold" data-testid={`text-cart-item-total-${item.id}`}>{formatNaira(Number(item.product.price) * item.quantity)}</p>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center border rounded-md bg-background">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-none"
                          onClick={() => updateCartItem({ id: item.id, quantity: Math.max(1, item.quantity - 1) })}
                          disabled={item.quantity <= 1}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center text-sm">{item.quantity}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-none"
                          onClick={() => updateCartItem({ id: item.id, quantity: item.quantity + 1 })}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground"
                        onClick={() => removeFromCart(item.id)}
                        data-testid={`button-remove-item-${item.id}`}
                      >
                        <Trash2 className="h-4 w-4 mr-2" /> Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-1">
              <div className="bg-muted/30 rounded-xl p-6 border sticky top-24">
                <h2 className="text-lg font-semibold mb-6">Order Summary</h2>
                
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span data-testid="text-subtotal">{formatNaira(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span data-testid="text-shipping">{shipping === 0 ? "Free" : formatNaira(shipping)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span data-testid="text-total">{formatNaira(total)}</span>
                  </div>
                </div>

                <Link href="/checkout">
                  <Button className="w-full" size="lg" data-testid="button-checkout">
                    Proceed to Checkout <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                
                <p className="text-xs text-muted-foreground text-center mt-4">
                  Secure checkout
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
