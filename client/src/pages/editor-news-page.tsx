import { useEffect, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  FileText,
  Calendar,
  ExternalLink,
  Image as ImageIcon,
  Newspaper,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { useToast } from "../hooks/use-toast";
import { EditorLayout } from "./editor-page";
import type { NewsItem } from "@shared/schema";

const emptyForm = {
  title: "",
  date: "",
  source: "",
  description: "",
  externalLink: "",
  imageUrl: "",
  pptUrl: "",
};

export default function EditorNewsPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NewsItem | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingPpt, setUploadingPpt] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const response = await fetch("/api/news");
      if (!response.ok) throw new Error("Failed to fetch news");
      setItems(await response.json());
    } catch {
      toast({
        title: "Error",
        description: "Failed to fetch news",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const uploadFile = async (
    file: File,
    endpoint: "/api/upload/image" | "/api/upload/ppt",
  ): Promise<string> => {
    const body = new FormData();
    body.append("file", file);
    const response = await fetch(endpoint, { method: "POST", body });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || "Upload failed");
    }
    const { url } = await response.json();
    return url as string;
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const url = await uploadFile(file, "/api/upload/image");
      setFormData((prev) => ({ ...prev, imageUrl: url }));
      toast({ title: "Success", description: "Image uploaded successfully" });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to upload image",
        variant: "destructive",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handlePptUpload = async (file: File) => {
    setUploadingPpt(true);
    try {
      const url = await uploadFile(file, "/api/upload/ppt");
      setFormData((prev) => ({ ...prev, pptUrl: url }));
      toast({ title: "Success", description: "Presentation uploaded successfully" });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to upload presentation",
        variant: "destructive",
      });
    } finally {
      setUploadingPpt(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.date) {
      toast({
        title: "Error",
        description: "Title and date are required",
        variant: "destructive",
      });
      return;
    }

    try {
      const payload = {
        title: formData.title,
        // Noon UTC avoids off-by-one day shifts across timezones for date-only input
        date: new Date(`${formData.date}T12:00:00.000Z`).toISOString(),
        source: formData.source || null,
        description: formData.description || null,
        externalLink: formData.externalLink || null,
        imageUrl: formData.imageUrl || null,
        pptUrl: formData.pptUrl || null,
      };

      const url = editingItem ? `/api/news/${editingItem.id}` : "/api/news";
      const method = editingItem ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData.message || "Failed to save");
      }

      await fetchItems();
      setIsDialogOpen(false);
      setEditingItem(null);
      setFormData(emptyForm);
      toast({
        title: "Success",
        description: editingItem ? "News updated successfully" : "News added successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save news",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (item: NewsItem) => {
    setEditingItem(item);
    setFormData({
      title: item.title,
      date: new Date(item.date).toISOString().split("T")[0],
      source: item.source || "",
      description: item.description || "",
      externalLink: item.externalLink || "",
      imageUrl: item.imageUrl || "",
      pptUrl: item.pptUrl || "",
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this news item?")) return;

    try {
      const response = await fetch(`/api/news/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete");
      await fetchItems();
      toast({ title: "Success", description: "News deleted successfully" });
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete news",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <EditorLayout>
        <div className="container mx-auto p-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-muted-foreground">Loading...</div>
          </div>
        </div>
      </EditorLayout>
    );
  }

  return (
    <EditorLayout>
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Manage News</h1>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setEditingItem(null);
                  setFormData(emptyForm);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add News
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {editingItem ? "Edit News" : "Add News Item"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="Headline or talk title"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Date *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, date: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="source">Source / Venue (Optional)</Label>
                  <Input
                    id="source"
                    value={formData.source}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, source: e.target.value }))
                    }
                    placeholder="e.g., University News, ICML 2024"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="externalLink">External Link (Optional)</Label>
                  <Input
                    id="externalLink"
                    type="url"
                    value={formData.externalLink}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        externalLink: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Short summary or note"
                    className="w-full px-3 py-2 border rounded-md text-sm"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="image">Image (Optional)</Label>
                  <div className="flex items-center space-x-2">
                    <Input
                      id="image"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file);
                      }}
                      disabled={uploadingImage}
                    />
                    {uploadingImage && (
                      <div className="text-sm text-muted-foreground">Uploading...</div>
                    )}
                  </div>
                  {formData.imageUrl && (
                    <div className="flex items-center gap-3 text-sm text-green-600">
                      <ImageIcon className="h-4 w-4" />
                      Image uploaded
                      <img
                        src={formData.imageUrl}
                        alt="Preview"
                        className="h-12 w-12 object-cover rounded border"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, imageUrl: "" }))
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ppt">PPT / Slides (Optional)</Label>
                  <div className="flex items-center space-x-2">
                    <Input
                      id="ppt"
                      type="file"
                      accept=".ppt,.pptx,.pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handlePptUpload(file);
                      }}
                      disabled={uploadingPpt}
                    />
                    {uploadingPpt && (
                      <div className="text-sm text-muted-foreground">Uploading...</div>
                    )}
                  </div>
                  {formData.pptUrl && (
                    <div className="text-sm text-green-600 flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Presentation uploaded
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, pptUrl: "" }))
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-2 border-t pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={!formData.title || !formData.date || uploadingImage || uploadingPpt}
                  >
                    {editingItem ? "Update" : "Add"} News
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All News ({items.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No news yet. Add your first item to get started.
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between p-4 border rounded-lg hover:bg-slate-50"
                  >
                    <div className="flex gap-4 flex-1 min-w-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt=""
                          className="h-16 w-16 object-cover rounded border shrink-0"
                        />
                      ) : (
                        <div className="h-16 w-16 rounded border bg-muted flex items-center justify-center shrink-0">
                          <Newspaper className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0 space-y-2">
                        <p className="font-medium text-lg">{item.title}</p>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {formatDate(item.date)}
                          </div>
                          {item.source && (
                            <span className="inline-block bg-slate-100 text-slate-700 text-xs font-medium px-2 py-1 rounded">
                              {item.source}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {item.description}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-3 text-sm">
                          {item.externalLink && (
                            <a
                              href={item.externalLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Article
                            </a>
                          )}
                          {item.pptUrl && (
                            <a
                              href={item.pptUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                            >
                              <FileText className="h-3 w-3" />
                              PPT
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 ml-4 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(item)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </EditorLayout>
  );
}
