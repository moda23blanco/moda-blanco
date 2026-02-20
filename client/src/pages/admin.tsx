import { useState } from "react";
import { Layout } from "@/components/layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { formatNaira } from "@/lib/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  BarChart3, Package, ShoppingCart, AlertTriangle, 
  TrendingUp, Upload, Edit, Trash2, Plus, RefreshCw,
  DollarSign, ArrowUpRight, ArrowDownRight, Users, Hash
} from "lucide-react";
import type { Product, Order, Inventory, Category } from "@shared/schema";

type Analytics = {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockProducts: number;
  totalProducts: number;
  totalCustomers: number;
  avgOrderValue: number;
  deliveredOrders: number;
  cancelledOrders: number;
  recentOrders: Order[];
  topProducts: { productId: number; name: string; totalSold: number; revenue: number }[];
  ordersByStatus: { status: string; count: number }[];
  revenueByDay: { date: string; revenue: number }[];
  inventoryValue: number;
};

type InventoryItem = Inventory & { product: Product };
type OrderWithItems = Order & { items: { product: Product; quantity: number; priceAtPurchase: string }[] };

type AuditLog = {
  id: number;
  userId: number;
  action: string;
  entityType: string;
  entityId: number;
  details: any;
  createdAt: string;
  username: string;
};

export default function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");

  const { data: analytics, isLoading: analyticsLoading } = useQuery<Analytics>({
    queryKey: ["/api/admin/analytics"],
    enabled: !!user && user.role === "admin",
  });

  const { data: inventory, isLoading: inventoryLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/admin/inventory"],
    enabled: !!user && user.role === "admin",
  });

  const { data: allOrders, isLoading: ordersLoading } = useQuery<OrderWithItems[]>({
    queryKey: ["/api/admin/orders"],
    enabled: !!user && user.role === "admin",
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: lowStockItems } = useQuery<InventoryItem[]>({
    queryKey: ["/api/admin/low-stock"],
    enabled: !!user && user.role === "admin",
  });

  const { data: auditLogs } = useQuery<AuditLog[]>({
    queryKey: ["/api/admin/audit-logs"],
    enabled: !!user && user.role === "admin",
  });

  if (!user || user.role !== "admin") {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You need admin privileges to access this page.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between gap-4 flex-wrap mb-8">
          <div>
            <h1 className="font-display font-bold text-3xl" data-testid="text-admin-title">Admin Portal</h1>
            <p className="text-muted-foreground">Manage your store</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-6 mb-8">
            <TabsTrigger value="dashboard" data-testid="tab-dashboard">
              <BarChart3 className="w-4 h-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="sales" data-testid="tab-sales">
              <TrendingUp className="w-4 h-4 mr-2" />
              Sales Report
            </TabsTrigger>
            <TabsTrigger value="products" data-testid="tab-products">
              <Package className="w-4 h-4 mr-2" />
              Products
            </TabsTrigger>
            <TabsTrigger value="inventory" data-testid="tab-inventory">
              <RefreshCw className="w-4 h-4 mr-2" />
              Inventory
            </TabsTrigger>
            <TabsTrigger value="orders" data-testid="tab-orders">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Orders
            </TabsTrigger>
            <TabsTrigger value="activity" data-testid="tab-activity">
              <Users className="w-4 h-4 mr-2" />
              Activity
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <DashboardTab analytics={analytics} isLoading={analyticsLoading} lowStockItems={lowStockItems} />
          </TabsContent>

          <TabsContent value="sales">
            <SalesReportTab analytics={analytics} orders={allOrders} isLoading={analyticsLoading} />
          </TabsContent>

          <TabsContent value="products">
            <ProductsTab inventory={inventory} categories={categories || []} />
          </TabsContent>

          <TabsContent value="inventory">
            <InventoryTab inventory={inventory} isLoading={inventoryLoading} />
          </TabsContent>

          <TabsContent value="orders">
            <OrdersTab orders={allOrders} isLoading={ordersLoading} />
          </TabsContent>

          <TabsContent value="activity">
            <ActivityTab auditLogs={auditLogs} />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

function DashboardTab({ analytics, isLoading, lowStockItems }: { analytics?: Analytics; isLoading: boolean; lowStockItems?: InventoryItem[] }) {
  if (isLoading) {
    return <div className="text-center py-12">Loading analytics...</div>;
  }

  const stats = [
    { title: "Total Revenue", value: formatNaira(analytics?.totalRevenue || 0), icon: DollarSign, color: "text-green-600", desc: "All time" },
    { title: "Total Orders", value: analytics?.totalOrders || 0, icon: ShoppingCart, color: "text-blue-600", desc: `${analytics?.pendingOrders || 0} pending` },
    { title: "Avg Order Value", value: formatNaira(analytics?.avgOrderValue || 0), icon: TrendingUp, color: "text-purple-600", desc: "Per order" },
    { title: "Low Stock Items", value: analytics?.lowStockProducts || 0, icon: AlertTriangle, color: "text-red-600", desc: "Below 10 units" },
    { title: "Total Products", value: analytics?.totalProducts || 0, icon: Package, color: "text-orange-600", desc: "Active products" },
    { title: "Inventory Value", value: formatNaira(analytics?.inventoryValue || 0), icon: Hash, color: "text-teal-600", desc: "Stock value" },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold" data-testid={`stat-${stat.title.toLowerCase().replace(/\s/g, "-")}`}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Best Selling Products
            </CardTitle>
            <CardDescription>Top products by units sold</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics?.topProducts.map((product, i) => (
                <div key={product.productId} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      i === 0 ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300" : 
                      i === 1 ? "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" : 
                      i === 2 ? "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300" : 
                      "bg-muted text-muted-foreground"
                    }`}>
                      {i + 1}
                    </div>
                    <div>
                      <span className="font-medium" data-testid={`text-top-product-${i}`}>{product.name}</span>
                      <p className="text-xs text-muted-foreground">{product.totalSold} units sold</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold" data-testid={`text-top-revenue-${i}`}>{formatNaira(product.revenue)}</p>
                  </div>
                </div>
              ))}
              {(!analytics?.topProducts || analytics.topProducts.length === 0) && (
                <p className="text-muted-foreground text-center py-4">No sales data yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Orders by Status</CardTitle>
            <CardDescription>Current order distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics?.ordersByStatus.map((status) => {
                const total = analytics.totalOrders || 1;
                const percentage = Math.round((status.count / total) * 100);
                return (
                  <div key={status.status} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant={
                        status.status === "delivered" ? "default" :
                        status.status === "cancelled" ? "destructive" :
                        status.status === "shipped" ? "default" :
                        "secondary"
                      }>
                        {status.status}
                      </Badge>
                      <span className="text-sm font-medium">{status.count} ({percentage}%)</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          status.status === "delivered" ? "bg-green-500" :
                          status.status === "cancelled" ? "bg-red-500" :
                          status.status === "shipped" ? "bg-blue-500" :
                          status.status === "processing" ? "bg-yellow-500" :
                          "bg-gray-400"
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenue (Last 7 Days)</CardTitle>
          <CardDescription>Daily revenue breakdown</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-2 h-48">
            {analytics?.revenueByDay.map((day, i) => {
              const maxRevenue = Math.max(...(analytics.revenueByDay.map(d => d.revenue) || [1]));
              const height = (day.revenue / maxRevenue) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground font-medium">{formatNaira(day.revenue)}</span>
                  <div 
                    className="w-full bg-primary/80 rounded-t transition-all"
                    style={{ height: `${Math.max(height, 5)}%` }}
                  />
                  <span className="text-xs text-muted-foreground">
                    {new Date(day.date).toLocaleDateString('en', { weekday: 'short' })}
                  </span>
                </div>
              );
            })}
            {(!analytics?.revenueByDay || analytics.revenueByDay.length === 0) && (
              <p className="text-muted-foreground text-center w-full py-8">No revenue data for the last 7 days</p>
            )}
          </div>
        </CardContent>
      </Card>

      {lowStockItems && lowStockItems.length > 0 && (
        <Card className="border-red-200 dark:border-red-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Low Stock Alerts
            </CardTitle>
            <CardDescription>Products with less than 10 units in stock need restocking</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Current Stock</TableHead>
                  <TableHead>Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lowStockItems.map((item) => (
                  <TableRow key={item.id} data-testid={`row-low-stock-${item.id}`}>
                    <TableCell className="font-medium">{item.product.name}</TableCell>
                    <TableCell className="text-muted-foreground">{item.product.sku}</TableCell>
                    <TableCell>
                      <Badge variant={item.quantity <= 5 ? "destructive" : "secondary"}>
                        {item.quantity} units
                      </Badge>
                    </TableCell>
                    <TableCell>{formatNaira(Number(item.product.price))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function SalesReportTab({ analytics, orders, isLoading }: { analytics?: Analytics; orders?: OrderWithItems[]; isLoading: boolean }) {
  if (isLoading) {
    return <div className="text-center py-12">Loading sales report...</div>;
  }

  const deliveredOrders = orders?.filter(o => o.status === "delivered") || [];
  const deliveredRevenue = deliveredOrders.reduce((sum, o) => sum + Number(o.total), 0);
  const pendingRevenue = (orders?.filter(o => o.status === "pending" || o.status === "processing") || [])
    .reduce((sum, o) => sum + Number(o.total), 0);
  const cancelledRevenue = (orders?.filter(o => o.status === "cancelled") || [])
    .reduce((sum, o) => sum + Number(o.total), 0);

  const productSalesMap = new Map<number, { name: string; unitsSold: number; revenue: number; avgPrice: number }>();
  orders?.forEach(order => {
    if (order.status !== "cancelled") {
      order.items.forEach(item => {
        const existing = productSalesMap.get(item.product.id);
        const itemRevenue = Number(item.priceAtPurchase) * item.quantity;
        if (existing) {
          existing.unitsSold += item.quantity;
          existing.revenue += itemRevenue;
          existing.avgPrice = existing.revenue / existing.unitsSold;
        } else {
          productSalesMap.set(item.product.id, {
            name: item.product.name,
            unitsSold: item.quantity,
            revenue: itemRevenue,
            avgPrice: Number(item.priceAtPurchase)
          });
        }
      });
    }
  });

  const productSales = Array.from(productSalesMap.values()).sort((a, b) => b.unitsSold - a.unitsSold);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold" data-testid="text-total-revenue">{formatNaira(analytics?.totalRevenue || 0)}</p>
            <p className="text-xs text-muted-foreground mt-1">From {analytics?.totalOrders || 0} orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-green-500" /> Completed Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600" data-testid="text-completed-revenue">{formatNaira(deliveredRevenue)}</p>
            <p className="text-xs text-muted-foreground mt-1">{deliveredOrders.length} delivered orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-orange-600">{formatNaira(pendingRevenue)}</p>
            <p className="text-xs text-muted-foreground mt-1">Awaiting fulfillment</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
              <ArrowDownRight className="w-3 h-3 text-red-500" /> Lost Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-600">{formatNaira(cancelledRevenue)}</p>
            <p className="text-xs text-muted-foreground mt-1">Cancelled orders</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Sales Breakdown</CardTitle>
          <CardDescription>Detailed sales performance per product including units sold and revenue</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8">#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Units Sold</TableHead>
                  <TableHead className="text-right">Avg Price</TableHead>
                  <TableHead className="text-right">Total Revenue</TableHead>
                  <TableHead className="text-right">% of Sales</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productSales.map((product, i) => {
                  const totalSalesRevenue = productSales.reduce((s, p) => s + p.revenue, 0) || 1;
                  const percentage = ((product.revenue / totalSalesRevenue) * 100).toFixed(1);
                  return (
                    <TableRow key={i} data-testid={`row-sales-product-${i}`}>
                      <TableCell className="font-medium">{i + 1}</TableCell>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant="secondary">{product.unitsSold}</Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatNaira(product.avgPrice)}</TableCell>
                      <TableCell className="text-right font-semibold">{formatNaira(product.revenue)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 bg-muted rounded-full h-2">
                            <div className="h-2 rounded-full bg-primary" style={{ width: `${percentage}%` }} />
                          </div>
                          <span className="text-sm text-muted-foreground">{percentage}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {productSales.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No sales data available</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ProductsTab({ inventory, categories }: { inventory?: InventoryItem[]; categories: Category[] }) {
  const { toast } = useToast();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    sku: "",
    categoryId: "",
    imageUrl: "",
    initialStock: "0"
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return apiRequest("POST", "/api/products", {
        ...data,
        price: data.price,
        categoryId: parseInt(data.categoryId),
        initialStock: parseInt(data.initialStock),
        isActive: true
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setShowAddDialog(false);
      resetForm();
      toast({ title: "Product created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create product", variant: "destructive" });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Product> }) => {
      return apiRequest("PATCH", `/api/admin/products/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audit-logs"] });
      setEditProduct(null);
      toast({ title: "Product updated successfully" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/admin/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audit-logs"] });
      toast({ title: "Product deleted" });
    }
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const formDataUpload = new FormData();
    formDataUpload.append("image", file);

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        credentials: "include",
        body: formDataUpload,
      });
      const data = await res.json();
      setImageUrl(data.url);
      setFormData(prev => ({ ...prev, imageUrl: data.url }));
      toast({ title: "Image uploaded successfully" });
    } catch (err) {
      toast({ title: "Failed to upload image", variant: "destructive" });
    } finally {
      setUploadingImage(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: "", description: "", price: "", sku: "", categoryId: "", imageUrl: "", initialStock: "0" });
    setImageUrl("");
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h2 className="text-xl font-semibold">Product Management</h2>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-product">
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Product</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(formData); }} className="space-y-4">
              <div className="space-y-2">
                <Label>Product Image</Label>
                <div className="flex items-center gap-4">
                  {imageUrl && (
                    <img src={imageUrl} alt="Preview" className="w-20 h-20 object-cover rounded" />
                  )}
                  <div>
                    <Input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      data-testid="input-product-image"
                    />
                    {uploadingImage && <p className="text-sm text-muted-foreground">Uploading...</p>}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input 
                    value={formData.name} 
                    onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                    required
                    data-testid="input-product-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>SKU</Label>
                  <Input 
                    value={formData.sku}
                    onChange={e => setFormData(p => ({ ...p, sku: e.target.value }))}
                    required
                    data-testid="input-product-sku"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea 
                  value={formData.description}
                  onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
                  required
                  data-testid="input-product-description"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Price (NGN)</Label>
                  <Input 
                    type="number" 
                    step="1"
                    value={formData.price}
                    onChange={e => setFormData(p => ({ ...p, price: e.target.value }))}
                    required
                    data-testid="input-product-price"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Initial Stock</Label>
                  <Input 
                    type="number"
                    value={formData.initialStock}
                    onChange={e => setFormData(p => ({ ...p, initialStock: e.target.value }))}
                    data-testid="input-product-stock"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={formData.categoryId} onValueChange={v => setFormData(p => ({ ...p, categoryId: v }))}>
                    <SelectTrigger data-testid="select-product-category">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-submit-product">
                {createMutation.isPending ? "Creating..." : "Create Product"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Image</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {inventory?.map((item) => (
              <TableRow key={item.id} data-testid={`row-product-${item.product.id}`}>
                <TableCell>
                  <img 
                    src={item.product.imageUrl || "https://via.placeholder.com/50"} 
                    alt={item.product.name}
                    className="w-12 h-12 object-cover rounded"
                  />
                </TableCell>
                <TableCell className="font-medium">{item.product.name}</TableCell>
                <TableCell>{item.product.sku}</TableCell>
                <TableCell>{formatNaira(item.product.price)}</TableCell>
                <TableCell>
                  <Badge variant={item.quantity < 10 ? "destructive" : "secondary"}>
                    {item.quantity} units
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={item.product.isActive ? "default" : "outline"}>
                    {item.product.isActive ? "Active" : "Inactive"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button 
                      size="icon" 
                      variant="ghost"
                      onClick={() => setEditProduct(item.product)}
                      data-testid={`button-edit-product-${item.product.id}`}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      size="icon" 
                      variant="ghost"
                      onClick={() => {
                        if (confirm("Delete this product?")) {
                          deleteMutation.mutate(item.product.id);
                        }
                      }}
                      data-testid={`button-delete-product-${item.product.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editProduct} onOpenChange={() => setEditProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
          </DialogHeader>
          {editProduct && (
            <EditProductForm 
              product={editProduct} 
              categories={categories}
              onSave={(data) => updateMutation.mutate({ id: editProduct.id, data })}
              isPending={updateMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditProductForm({ product, categories, onSave, isPending }: { 
  product: Product; 
  categories: Category[];
  onSave: (data: Partial<Product>) => void;
  isPending: boolean;
}) {
  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(product.description);
  const [price, setPrice] = useState(product.price);
  const [isActive, setIsActive] = useState(product.isActive);

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ name, description, price, isActive }); }} className="space-y-4">
      <div className="space-y-2">
        <Label>Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} data-testid="input-edit-name" />
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea value={description} onChange={e => setDescription(e.target.value)} data-testid="input-edit-description" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Price (NGN)</Label>
          <Input type="number" step="1" value={price} onChange={e => setPrice(e.target.value)} data-testid="input-edit-price" />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select value={isActive ? "active" : "inactive"} onValueChange={v => setIsActive(v === "active")}>
            <SelectTrigger data-testid="select-edit-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={isPending} data-testid="button-save-product">
        {isPending ? "Saving..." : "Save Changes"}
      </Button>
    </form>
  );
}

function InventoryTab({ inventory, isLoading }: { inventory?: InventoryItem[]; isLoading: boolean }) {
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newQuantity, setNewQuantity] = useState("");
  const [editingPriceId, setEditingPriceId] = useState<number | null>(null);
  const [newPrice, setNewPrice] = useState("");

  const updateStockMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: number; quantity: number }) => {
      return apiRequest("PATCH", `/api/admin/inventory/${productId}`, { quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audit-logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/low-stock"] });
      setEditingId(null);
      toast({ title: "Stock updated" });
    }
  });

  const updatePriceMutation = useMutation({
    mutationFn: async ({ productId, price }: { productId: number; price: string }) => {
      return apiRequest("PATCH", `/api/admin/products/${productId}`, { price });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audit-logs"] });
      setEditingPriceId(null);
      toast({ title: "Price updated" });
    }
  });

  if (isLoading) {
    return <div className="text-center py-12">Loading inventory...</div>;
  }

  const lowStock = inventory?.filter(i => i.quantity < 10) || [];
  const totalStockValue = inventory?.reduce((sum, item) => sum + (Number(item.product.price) * item.quantity), 0) || 0;
  const totalUnits = inventory?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total Stock Value</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold" data-testid="text-stock-value">{formatNaira(totalStockValue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total Units</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold" data-testid="text-total-units">{totalUnits}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Low Stock Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-600" data-testid="text-low-stock-count">{lowStock.length}</p>
          </CardContent>
        </Card>
      </div>

      {lowStock.length > 0 && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Low Stock Alert ({lowStock.length} items)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lowStock.map(item => (
                <div key={item.id} className="flex items-center justify-between p-2 bg-destructive/10 rounded">
                  <span className="font-medium">{item.product.name}</span>
                  <Badge variant="destructive">{item.quantity} units</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Stock Value</TableHead>
              <TableHead>Reserved</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {inventory?.map((item) => (
              <TableRow key={item.id} data-testid={`row-inventory-${item.productId}`}>
                <TableCell className="font-medium">{item.product.name}</TableCell>
                <TableCell>{item.product.sku}</TableCell>
                <TableCell>
                  {editingPriceId === item.product.id ? (
                    <div className="flex items-center gap-2">
                      <Input 
                        type="number"
                        value={newPrice}
                        onChange={e => setNewPrice(e.target.value)}
                        className="w-28"
                        autoFocus
                        data-testid={`input-price-${item.product.id}`}
                      />
                      <Button 
                        size="sm"
                        onClick={() => updatePriceMutation.mutate({ productId: item.product.id, price: newPrice })}
                        disabled={updatePriceMutation.isPending}
                        data-testid={`button-save-price-${item.product.id}`}
                      >
                        Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingPriceId(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <span 
                      className="cursor-pointer hover:underline" 
                      onClick={() => { setEditingPriceId(item.product.id); setNewPrice(item.product.price); }}
                      data-testid={`text-price-${item.product.id}`}
                    >
                      {formatNaira(item.product.price)}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  {editingId === item.productId ? (
                    <Input 
                      type="number"
                      value={newQuantity}
                      onChange={e => setNewQuantity(e.target.value)}
                      className="w-24"
                      autoFocus
                      data-testid={`input-quantity-${item.productId}`}
                    />
                  ) : (
                    <Badge variant={item.quantity < 10 ? "destructive" : "secondary"}>
                      {item.quantity} units
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="font-medium">{formatNaira(Number(item.product.price) * item.quantity)}</TableCell>
                <TableCell>{item.reserved}</TableCell>
                <TableCell className="text-right">
                  {editingId === item.productId ? (
                    <div className="flex justify-end gap-2">
                      <Button 
                        size="sm"
                        onClick={() => updateStockMutation.mutate({ productId: item.productId!, quantity: parseInt(newQuantity) })}
                        disabled={updateStockMutation.isPending}
                        data-testid={`button-save-quantity-${item.productId}`}
                      >
                        Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => { setEditingId(item.productId!); setNewQuantity(item.quantity.toString()); }}
                      data-testid={`button-edit-inventory-${item.productId}`}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Update Stock
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function OrdersTab({ orders, isLoading }: { orders?: OrderWithItems[]; isLoading: boolean }) {
  const { toast } = useToast();

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      return apiRequest("PATCH", `/api/admin/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/audit-logs"] });
      toast({ title: "Order status updated" });
    }
  });

  if (isLoading) {
    return <div className="text-center py-12">Loading orders...</div>;
  }

  const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    pending: "secondary",
    processing: "outline",
    shipped: "default",
    delivered: "default",
    cancelled: "destructive"
  };

  return (
    <div className="space-y-6">
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders?.map((order) => (
              <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                <TableCell className="font-medium">#{order.id}</TableCell>
                <TableCell>{new Date(order.createdAt!).toLocaleDateString()}</TableCell>
                <TableCell>
                  <div className="text-sm">
                    {order.items.slice(0, 2).map((item, i) => (
                      <div key={i}>{item.product.name} x{item.quantity}</div>
                    ))}
                    {order.items.length > 2 && (
                      <span className="text-muted-foreground">+{order.items.length - 2} more</span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="font-semibold">{formatNaira(order.total)}</TableCell>
                <TableCell>
                  <Badge variant={statusColors[order.status || "pending"]}>
                    {order.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Select 
                    value={order.status || "pending"} 
                    onValueChange={(status) => updateStatusMutation.mutate({ id: order.id, status })}
                    disabled={updateStatusMutation.isPending}
                  >
                    <SelectTrigger className="w-32" data-testid={`select-order-status-${order.id}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="processing">Processing</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function ActivityTab({ auditLogs }: { auditLogs?: AuditLog[] }) {
  const actionLabels: Record<string, string> = {
    update_status: "Updated order status",
    update_stock: "Updated inventory stock",
    update_product: "Updated product details",
    delete_product: "Deleted product",
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Recent Admin Activity</CardTitle>
          <CardDescription>Audit log of all admin actions</CardDescription>
        </CardHeader>
        <CardContent>
          {(!auditLogs || auditLogs.length === 0) ? (
            <p className="text-muted-foreground text-center py-8" data-testid="text-no-activity">No activity recorded yet. Admin actions will appear here.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map((log) => (
                  <TableRow key={log.id} data-testid={`row-audit-${log.id}`}>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-medium">{log.username || "Unknown"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {actionLabels[log.action] || log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {log.entityType} #{log.entityId}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                      {log.details ? JSON.stringify(log.details) : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
