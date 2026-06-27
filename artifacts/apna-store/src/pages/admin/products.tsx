import { useState } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, useToggleProductAvailability, getGetProductsQueryKey, getGetCategoriesQueryKey } from "@workspace/api-client-react";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Plus, Search, Pencil, Trash2, Image as ImageIcon, Upload, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useUpload } from "@workspace/object-storage-web";

export default function AdminProducts() {
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [imagePath, setImagePath] = useState("");
  const [imagePreview, setImagePreview] = useState("");

  const { data: products, isLoading } = useGetProducts({ search: search || undefined }, { query: { queryKey: getGetProductsQueryKey({ search: search || undefined }) }});

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const toggleAvail = useToggleProductAvailability();

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { uploadFile, isUploading, progress } = useUpload({
    getUploadUrl: async (file) => {
      const res = await fetch("/api/storage/uploads/request-url", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      const data = await res.json();
      return { uploadURL: data.uploadURL, objectPath: data.objectPath };
    },
    onSuccess: ({ objectPath }) => {
      const servingUrl = `/api/storage${objectPath}`;
      setImagePath(servingUrl);
      setImagePreview(servingUrl);
      toast({ title: "Image uploaded!" });
    },
    onError: () => {
      toast({ title: "Upload failed", description: "دوبارہ کوشش کریں", variant: "destructive" });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "صرف image files", variant: "destructive" });
      return;
    }
    const preview = URL.createObjectURL(file);
    setImagePreview(preview);
    uploadFile(file);
  };

  const resetForm = () => {
    setName(""); setPrice(""); setCategory(""); setImagePath(""); setImagePreview("");
    setEditingId(null); setIsFormOpen(false);
  };

  const handleEdit = (product: any) => {
    setName(product.name);
    setPrice(product.price.toString());
    setCategory(product.category);
    setImagePath(product.imagePath || "");
    setImagePreview(product.imagePath || "");
    setEditingId(product.id);
    setIsFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading) {
      toast({ title: "Image upload جاری ہے", description: "مکمل ہونے کا انتظار کریں" });
      return;
    }
    const data = { name, price: Number(price), category, imagePath: imagePath || undefined };

    if (editingId) {
      updateProduct.mutate({ id: editingId, data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetCategoriesQueryKey() });
          toast({ title: "Product updated" });
          resetForm();
        }
      });
    } else {
      createProduct.mutate({ data }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetCategoriesQueryKey() });
          toast({ title: "Product created" });
          resetForm();
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this product permanently?")) {
      deleteProduct.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey() });
          toast({ title: "Product deleted" });
        }
      });
    }
  };

  const handleToggle = (id: number) => {
    toggleAvail.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey() });
      }
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Catalog</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage products, pricing, and stock.</p>
          </div>
          <Button onClick={() => setIsFormOpen(true)} className="gap-2">
            <Plus size={16} /> Add Product
          </Button>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search catalog..."
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold w-16">Img</th>
                  <th className="px-4 py-3 font-semibold">Name & Category</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold text-center">In Stock</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {isLoading ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">Loading...</td></tr>
                ) : products?.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">کوئی product نہیں — Add Product کریں</td></tr>
                ) : products?.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <div className="w-10 h-10 bg-muted rounded-md flex items-center justify-center overflow-hidden shrink-0 border">
                        {p.imagePath ? (
                          <img src={p.imagePath} alt="" className="object-contain w-full h-full mix-blend-multiply p-1" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-muted-foreground/30" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-foreground">{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.category}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-primary">{formatPKR(p.price)}</td>
                    <td className="px-4 py-3 text-center">
                      <Switch checked={p.available} onCheckedChange={() => handleToggle(p.id)} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => handleEdit(p)}>
                          <Pencil size={16} />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(p.id)}>
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Dialog open={isFormOpen} onOpenChange={(o) => !o && resetForm()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Product" : "Add Product"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Product Name</Label>
              <Input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Basmati Rice 5kg" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Price (PKR)</Label>
                <Input required type="number" min="0" value={price} onChange={e => setPrice(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input required value={category} onChange={e => setCategory(e.target.value)} placeholder="e.g. Grains" />
              </div>
            </div>

            {/* Image Upload Section */}
            <div className="space-y-2">
              <Label>Product Image</Label>
              <div className="flex gap-3 items-start">
                {/* Preview */}
                <div className="w-20 h-20 rounded-lg border-2 border-dashed border-muted-foreground/30 flex items-center justify-center bg-muted/20 shrink-0 overflow-hidden">
                  {imagePreview ? (
                    <img src={imagePreview} alt="" className="w-full h-full object-contain p-1" />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-muted-foreground/40" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  {/* Upload from phone/laptop */}
                  <label className={`flex items-center gap-2 px-3 py-2 rounded-md border text-sm font-medium cursor-pointer transition-colors ${isUploading ? "opacity-50 cursor-not-allowed" : "hover:bg-muted/50 border-primary/40 text-primary"}`}>
                    <Upload size={14} />
                    {isUploading ? `Uploading... ${progress}%` : "فون/لیپ ٹاپ سے Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isUploading}
                      onChange={handleFileChange}
                    />
                  </label>
                  {/* URL option */}
                  <Input
                    value={imagePath.startsWith("/api/storage") ? "" : imagePath}
                    onChange={e => { setImagePath(e.target.value); setImagePreview(e.target.value); }}
                    placeholder="یا image URL paste کریں"
                    className="text-xs"
                    disabled={isUploading}
                  />
                  {imagePath && (
                    <button type="button" onClick={() => { setImagePath(""); setImagePreview(""); }}
                      className="text-xs text-destructive flex items-center gap-1 hover:underline">
                      <X size={12} /> Remove image
                    </button>
                  )}
                </div>
              </div>
              {isUploading && (
                <div className="w-full bg-muted rounded-full h-1.5">
                  <div className="bg-primary h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
              <Button type="submit" disabled={createProduct.isPending || updateProduct.isPending || isUploading}>
                {editingId ? "Save Changes" : "Create Product"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
