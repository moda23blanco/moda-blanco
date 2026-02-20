import { useParams } from "wouter";
import { Layout } from "@/components/layout";
import { useProduct } from "@/hooks/use-products";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Minus, Plus, Truck, ShieldCheck, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { formatNaira } from "@/lib/format";

export default function ProductDetail() {
  const { id } = useParams();
  const { data: product, isLoading } = useProduct(Number(id));
  const { addToCart, isAdding } = useCart();
  const [quantity, setQuantity] = useState(1);

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <div className="grid md:grid-cols-2 gap-12">
            <div className="aspect-square bg-muted animate-pulse rounded-xl" />
            <div className="space-y-4">
              <div className="h-8 w-2/3 bg-muted animate-pulse rounded" />
              <div className="h-4 w-1/3 bg-muted animate-pulse rounded" />
              <div className="h-24 w-full bg-muted animate-pulse rounded" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!product) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <h1 className="text-2xl font-bold mb-4">Product Not Found</h1>
          <Link href="/products">
            <Button>Return to Shop</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        <Link href="/products" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Shop
        </Link>
        
        <div className="grid md:grid-cols-2 gap-12 lg:gap-20">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-gray-100">
            <img 
              src={product.imageUrl || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200&q=80"} 
              alt={product.name}
              className="h-full w-full object-cover object-center"
              data-testid="img-product-detail"
            />
            {product.stock <= 0 && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="bg-white px-6 py-2 rounded-full font-bold uppercase tracking-wider text-lg">
                  Out of Stock
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <h1 className="font-display font-bold text-4xl mb-4" data-testid="text-product-name">{product.name}</h1>
            <div className="text-2xl font-medium mb-8" data-testid="text-product-price">{formatNaira(product.price)}</div>
            
            <p className="text-muted-foreground leading-relaxed mb-8 text-lg" data-testid="text-product-description">
              {product.description}
            </p>

            <div className="space-y-6">
              <div className="flex items-center space-x-4">
                <div className="flex items-center border rounded-md">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-10 w-10 rounded-none"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1 || product.stock <= 0}
                    data-testid="button-decrease-qty"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-12 text-center font-medium" data-testid="text-quantity">{quantity}</span>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-10 w-10 rounded-none"
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    disabled={quantity >= product.stock || product.stock <= 0}
                    data-testid="button-increase-qty"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                
                <Button 
                  size="lg" 
                  className="flex-1 h-10 text-base"
                  disabled={product.stock <= 0 || isAdding}
                  onClick={() => addToCart({ productId: product.id, quantity })}
                  data-testid="button-add-to-cart"
                >
                  {isAdding ? "Adding..." : product.stock > 0 ? "Add to Cart" : "Out of Stock"}
                </Button>
              </div>

              {product.stock > 0 && product.stock < 10 && (
                <p className="text-red-500 text-sm font-medium" data-testid="text-low-stock">
                  Only {product.stock} left in stock - order soon
                </p>
              )}
              
              <div className="pt-8 border-t space-y-4">
                <div className="flex items-center text-sm text-muted-foreground">
                  <Truck className="mr-3 h-5 w-5" />
                  <span>Free shipping on orders over {formatNaira(100000)}</span>
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <ShieldCheck className="mr-3 h-5 w-5" />
                  <span>2-year warranty included</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
