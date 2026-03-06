/**
 * KnowledgeBase — Admin page for managing SOPs and knowledge base documents.
 * Features: category management, rich text editing, search, publish/unpublish.
 */
import { useState, useMemo, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  BookOpen,
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  FolderOpen,
  FileText,
  Shield,
  Truck,
  Users,
  Wrench,
  Loader2,
  Save,
  X,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";

const CATEGORY_ICONS: Record<string, typeof Shield> = {
  Shield,
  Truck,
  Users,
  Wrench,
  FileText,
  BookOpen,
  FolderOpen,
};

const DEFAULT_CATEGORIES = [
  { name: "Safety", description: "Health & safety procedures, incident reporting", icon: "Shield" },
  { name: "Operations", description: "Delivery procedures, loading, route management", icon: "Truck" },
  { name: "HR", description: "Leave policies, employment guidelines, conduct", icon: "Users" },
  { name: "Vehicle", description: "Vehicle checks, maintenance, breakdown procedures", icon: "Wrench" },
];

// ---- Category Dialog ----
function CategoryDialog({
  open,
  onOpenChange,
  editCategory,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editCategory?: { id: number; name: string; description: string | null; icon: string | null; sortOrder: number };
}) {
  const [name, setName] = useState(editCategory?.name || "");
  const [description, setDescription] = useState(editCategory?.description || "");
  const [icon, setIcon] = useState(editCategory?.icon || "FileText");
  const [sortOrder, setSortOrder] = useState(editCategory?.sortOrder?.toString() || "0");

  const utils = trpc.useUtils();

  const createMutation = trpc.driver.admin.createSopCategory.useMutation({
    onSuccess: () => {
      utils.driver.admin.getSopCategories.invalidate();
      onOpenChange(false);
      toast.success("Category created");
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.driver.admin.updateSopCategory.useMutation({
    onSuccess: () => {
      utils.driver.admin.getSopCategories.invalidate();
      onOpenChange(false);
      toast.success("Category updated");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSave = () => {
    if (editCategory) {
      updateMutation.mutate({
        id: editCategory.id,
        name,
        description: description || undefined,
        icon,
        sortOrder: parseInt(sortOrder) || 0,
      });
    } else {
      createMutation.mutate({
        name,
        description: description || undefined,
        icon,
        sortOrder: parseInt(sortOrder) || 0,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editCategory ? "Edit Category" : "New Category"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Name *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Safety" />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Icon</Label>
              <Select value={icon} onValueChange={setIcon}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(CATEGORY_ICONS).map((k) => (
                    <SelectItem key={k} value={k}>{k}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Sort Order</Label>
              <Input value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} type="number" min="0" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={!name || createMutation.isPending || updateMutation.isPending}>
            {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {editCategory ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---- Document Editor Dialog ----
function DocumentEditorDialog({
  open,
  onOpenChange,
  categories,
  editDoc,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  categories: Array<{ id: number; name: string }>;
  editDoc?: {
    id: number;
    categoryId: number;
    title: string;
    content: string;
    contentPlain: string | null;
    tags: string[] | null;
    isPublished: number;
  };
}) {
  const [title, setTitle] = useState(editDoc?.title || "");
  const [categoryId, setCategoryId] = useState(editDoc?.categoryId?.toString() || (categories[0]?.id?.toString() || ""));
  const [content, setContent] = useState(editDoc?.content || "");
  const [tags, setTags] = useState(editDoc?.tags?.join(", ") || "");
  const [isPublished, setIsPublished] = useState(editDoc?.isPublished ?? 1);

  const utils = trpc.useUtils();

  // Strip HTML for plain text version
  const stripHtml = (html: string) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };

  const createMutation = trpc.driver.admin.createSopDocument.useMutation({
    onSuccess: () => {
      utils.driver.admin.getSopDocuments.invalidate();
      onOpenChange(false);
      toast.success("Document created");
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.driver.admin.updateSopDocument.useMutation({
    onSuccess: () => {
      utils.driver.admin.getSopDocuments.invalidate();
      onOpenChange(false);
      toast.success("Document updated");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSave = () => {
    const parsedTags = tags.split(",").map((t) => t.trim()).filter(Boolean);
    const contentPlain = stripHtml(content);

    if (editDoc) {
      updateMutation.mutate({
        id: editDoc.id,
        categoryId: parseInt(categoryId),
        title,
        content,
        contentPlain,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
        isPublished,
      });
    } else {
      createMutation.mutate({
        categoryId: parseInt(categoryId),
        title,
        content,
        contentPlain,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
        isPublished,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            {editDoc ? "Edit Document" : "New SOP Document"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Incident Reporting Procedure" />
            </div>
            <div className="space-y-2">
              <Label>Category *</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Content *</Label>
            <p className="text-xs text-muted-foreground">
              Use HTML formatting: &lt;h2&gt;, &lt;h3&gt;, &lt;p&gt;, &lt;ul&gt;/&lt;ol&gt;/&lt;li&gt;, &lt;strong&gt;, &lt;em&gt;. Or write plain text.
            </p>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the SOP content here. You can use HTML tags for formatting."
              className="min-h-[300px] font-mono text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Tags (comma-separated)</Label>
              <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="safety, incident, reporting" />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={isPublished.toString()} onValueChange={(v) => setIsPublished(parseInt(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Published</SelectItem>
                  <SelectItem value="0">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={!title || !content || !categoryId || createMutation.isPending || updateMutation.isPending}
          >
            {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Save className="w-4 h-4 mr-1" />
            {editDoc ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---- Main Page ----
export default function KnowledgeBase() {
  const [activeTab, setActiveTab] = useState("documents");
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [showDocDialog, setShowDocDialog] = useState(false);
  const [editCategory, setEditCategory] = useState<any>(null);
  const [editDoc, setEditDoc] = useState<any>(null);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: categories, isLoading: catsLoading } = trpc.driver.admin.getSopCategories.useQuery();
  const { data: documents, isLoading: docsLoading } = trpc.driver.admin.getSopDocuments.useQuery({
    categoryId: filterCategory !== "all" ? parseInt(filterCategory) : undefined,
  });

  const utils = trpc.useUtils();

  const deleteCatMutation = trpc.driver.admin.deleteSopCategory.useMutation({
    onSuccess: () => {
      utils.driver.admin.getSopCategories.invalidate();
      toast.success("Category deleted");
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteDocMutation = trpc.driver.admin.deleteSopDocument.useMutation({
    onSuccess: () => {
      utils.driver.admin.getSopDocuments.invalidate();
      toast.success("Document deleted");
    },
    onError: (err) => toast.error(err.message),
  });

  const togglePublishMutation = trpc.driver.admin.updateSopDocument.useMutation({
    onSuccess: () => {
      utils.driver.admin.getSopDocuments.invalidate();
      toast.success("Document updated");
    },
  });

  const initDefaultCategories = trpc.driver.admin.createSopCategory.useMutation({
    onSuccess: () => utils.driver.admin.getSopCategories.invalidate(),
  });

  // Filter documents by search
  const filteredDocs = useMemo(() => {
    if (!documents) return [];
    if (!searchQuery) return documents;
    const q = searchQuery.toLowerCase();
    return documents.filter(
      (d) =>
        d.document.title.toLowerCase().includes(q) ||
        d.categoryName.toLowerCase().includes(q) ||
        d.document.contentPlain?.toLowerCase().includes(q)
    );
  }, [documents, searchQuery]);

  const handleInitCategories = () => {
    DEFAULT_CATEGORIES.forEach((cat, i) => {
      initDefaultCategories.mutate({ ...cat, sortOrder: i });
    });
    toast.success("Default categories created");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <BookOpen className="w-6 h-6" />
            Knowledge Base
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage SOPs and procedures for drivers
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setEditCategory(null);
              setShowCategoryDialog(true);
            }}
          >
            <FolderOpen className="w-4 h-4 mr-1" />
            New Category
          </Button>
          <Button
            onClick={() => {
              setEditDoc(null);
              setShowDocDialog(true);
            }}
            disabled={!categories || categories.length === 0}
          >
            <Plus className="w-4 h-4 mr-1" />
            New Document
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="documents" className="gap-1.5">
            <FileText className="w-4 h-4" />
            Documents ({filteredDocs.length})
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-1.5">
            <FolderOpen className="w-4 h-4" />
            Categories ({categories?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="mt-4">
          {/* Filters */}
          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents..."
                className="pl-9"
              />
            </div>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories?.map((c) => (
                  <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {docsLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl">
              <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">No documents yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                {categories && categories.length === 0
                  ? "Create categories first, then add documents"
                  : "Click 'New Document' to create your first SOP"}
              </p>
              {categories && categories.length === 0 && (
                <Button onClick={handleInitCategories} variant="outline" size="sm" className="mt-3">
                  Create Default Categories
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredDocs.map((item) => (
                <div
                  key={item.document.id}
                  className="bg-card border border-border rounded-xl p-4 flex items-center justify-between hover:bg-muted/30 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {item.categoryName}
                      </span>
                      {item.document.isPublished === 0 && (
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800">
                          Draft
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-foreground truncate">{item.document.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                      {item.document.contentPlain?.slice(0, 120) || "No content preview"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 ml-4 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        togglePublishMutation.mutate({
                          id: item.document.id,
                          isPublished: item.document.isPublished === 1 ? 0 : 1,
                        })
                      }
                      title={item.document.isPublished === 1 ? "Unpublish" : "Publish"}
                    >
                      {item.document.isPublished === 1 ? (
                        <Eye className="w-4 h-4 text-green-600" />
                      ) : (
                        <EyeOff className="w-4 h-4 text-muted-foreground" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditDoc({
                          id: item.document.id,
                          categoryId: item.document.categoryId,
                          title: item.document.title,
                          content: item.document.content,
                          contentPlain: item.document.contentPlain,
                          tags: item.document.tags,
                          isPublished: item.document.isPublished,
                        });
                        setShowDocDialog(true);
                      }}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (confirm("Delete this document?")) {
                          deleteDocMutation.mutate({ id: item.document.id });
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="mt-4">
          {catsLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : !categories || categories.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl">
              <FolderOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">No categories yet</p>
              <Button onClick={handleInitCategories} variant="outline" size="sm" className="mt-3">
                Create Default Categories (Safety, Operations, HR, Vehicle)
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categories.map((cat) => {
                const IconComp = CATEGORY_ICONS[cat.icon || "FileText"] || FileText;
                return (
                  <div
                    key={cat.id}
                    className="bg-card border border-border rounded-xl p-4 flex items-start justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <IconComp className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">{cat.name}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">{cat.description || "No description"}</p>
                        <p className="text-[10px] text-muted-foreground/60 mt-1">Sort order: {cat.sortOrder}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditCategory(cat);
                          setShowCategoryDialog(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (confirm("Delete this category? Documents in this category will become orphaned.")) {
                            deleteCatMutation.mutate({ id: cat.id });
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      {showCategoryDialog && (
        <CategoryDialog
          open={showCategoryDialog}
          onOpenChange={setShowCategoryDialog}
          editCategory={editCategory}
        />
      )}
      {showDocDialog && categories && categories.length > 0 && (
        <DocumentEditorDialog
          open={showDocDialog}
          onOpenChange={setShowDocDialog}
          categories={categories}
          editDoc={editDoc}
        />
      )}
    </div>
  );
}
