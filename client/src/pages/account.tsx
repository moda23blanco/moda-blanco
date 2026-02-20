import { Layout } from "@/components/layout";
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatNaira } from "@/lib/format";

export default function AccountPage() {
  const { user } = useAuth();
  
  const { data: orders, isLoading } = useQuery({
    queryKey: [api.orders.list.path],
    queryFn: async () => {
      const res = await fetch(api.orders.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch orders");
      return api.orders.list.responses[200].parse(await res.json());
    },
    enabled: !!user,
  });

  if (!user) return <div className="text-center pt-24">Please login to view account.</div>;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        <div className="mb-12">
          <h1 className="font-display font-bold text-3xl mb-2">My Account</h1>
          <p className="text-muted-foreground">Welcome back, {user.username}</p>
        </div>

        <h2 className="font-semibold text-xl mb-6">Order History</h2>
        
        {isLoading ? (
          <div>Loading orders...</div>
        ) : orders && orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="border rounded-lg p-6 flex items-center justify-between bg-card" data-testid={`order-row-${order.id}`}>
                <div>
                  <div className="font-medium mb-1">Order #{order.id}</div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(order.createdAt!).toLocaleDateString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold mb-1" data-testid={`text-order-total-${order.id}`}>{formatNaira(order.total)}</div>
                  <Badge variant={order.status === 'delivered' ? 'default' : 'secondary'}>
                    {order.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-muted/20 rounded-lg">
            <p className="mb-4">You haven't placed any orders yet.</p>
            <Link href="/products">
              <Button data-testid="button-start-shopping">Start Shopping</Button>
            </Link>
          </div>
        )}
      </div>
    </Layout>
  );
}
