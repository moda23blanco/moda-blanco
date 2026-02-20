import { Link } from "wouter";
import { type ProductWithStock } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/use-cart";
import { motion } from "framer-motion";
import { formatNaira } from "@/lib/format";

interface ProductCardProps {
  product: ProductWithStock;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, isAdding } = useCart();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addToCart({ productId: product.id, quantity: 1 });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="group relative"
    >
      <Link href={`/products/${product.id}`}>
        <div className="aspect-[3/4] overflow-hidden rounded-lg bg-gray-100 mb-4">
          <img
            src={product.imageUrl || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80"}
            alt={product.name}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            data-testid={`img-product-${product.id}`}
          />
          {product.stock <= 0 && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="bg-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
                Out of Stock
              </span>
            </div>
          )}
        </div>
        
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-medium text-lg leading-tight group-hover:underline decoration-1 underline-offset-4" data-testid={`text-product-name-${product.id}`}>
              {product.name}
            </h3>
            <p className="text-sm text-muted-foreground mt-1" data-testid={`text-product-price-${product.id}`}>
              {formatNaira(product.price)}
            </p>
          </div>
          
          <Button
            size="sm"
            variant="secondary"
            className="opacity-0 group-hover:opacity-100 transition-opacity"
            disabled={product.stock <= 0 || isAdding}
            onClick={handleAddToCart}
            data-testid={`button-add-to-cart-${product.id}`}
          >
            Add
          </Button>
        </div>
      </Link>
    </motion.div>
  );
}
