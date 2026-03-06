/**
 * KnowledgeBase — SOP management with categories, document viewer, search, and seeding.
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import {
  BookOpen, Search, Plus, FolderOpen, FileText, ChevronLeft,
  Pencil, Trash2, Download, Clock, User, Sparkles, AlertTriangle,
  Shield, Truck, Heart, Fuel, ClipboardList,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, any> = {
  "clipboard-list": ClipboardList,
  "shield": Shield,
  "truck": Truck,
  "heart": Heart,
  "fuel": Fuel,
  "alert-triangle": AlertTriangle,
  "book-open": BookOpen,
  "file-text": FileText,
};

export default function KnowledgeBase() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<any>(null);
  const [createDocOpen, setCreateDocOpen] = useState(false);
  const [createCatOpen, setCreateCatOpen] = useState(false);
  const [editDocOpen, setEditDocOpen] = useState(false);
  const [editDoc, setEditDoc] = useState<any>(null);

  // Form state
  const [newDoc, setNewDoc] = useState({ title: "", content: "", categoryId: 0, version: "1.0" });
  const [newCat, setNewCat] = useState({ name: "", description: "", icon: "book-open", color: "#3b82f6" });

  const utils = trpc.useUtils();
  const { data: categories = [], isLoading: catsLoading } = trpc.sop.getCategories.useQuery();
  const { data: allDocuments = [], isLoading: docsLoading } = trpc.sop.getDocuments.useQuery(
    selectedCategory ? { categoryId: selectedCategory } : undefined
  );

  // Client-side search filtering
  const documents = useMemo(() => {
    if (!search) return allDocuments;
    const q = search.toLowerCase();
    return allDocuments.filter((d: any) =>
      d.title.toLowerCase().includes(q) || (d.content || "").toLowerCase().includes(q)
    );
  }, [allDocuments, search]);

  const seedSOPs = trpc.sop.seedTemplates.useMutation({
    onSuccess: (data: any) => {
      utils.sop.getCategories.invalidate();
      utils.sop.getDocuments.invalidate();
      toast.success(data.message);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const createDocument = trpc.sop.createDocument.useMutation({
    onSuccess: () => {
      utils.sop.getDocuments.invalidate();
      toast.success("Document created");
      setCreateDocOpen(false);
      setNewDoc({ title: "", content: "", categoryId: 0, version: "1.0" });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const updateDocument = trpc.sop.updateDocument.useMutation({
    onSuccess: () => {
      utils.sop.getDocuments.invalidate();
      toast.success("Document updated");
      setEditDocOpen(false);
      if (selectedDoc && editDoc && selectedDoc.id === editDoc.id) {
        setSelectedDoc({ ...selectedDoc, ...editDoc });
      }
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteDocument = trpc.sop.deleteDocument.useMutation({
    onSuccess: () => {
      utils.sop.getDocuments.invalidate();
      toast.success("Document deleted");
      setSelectedDoc(null);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const createCategory = trpc.sop.createCategory.useMutation({
    onSuccess: () => {
      utils.sop.getCategories.invalidate();
      toast.success("Category created");
      setCreateCatOpen(false);
      setNewCat({ name: "", description: "", icon: "book-open", color: "#3b82f6" });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const catMap = useMemo(() => {
    const m: Record<number, any> = {};
    for (const c of categories) m[c.id] = c;
    return m;
  }, [categories]);

  const isLoading = catsLoading || docsLoading;

  // Document detail view
  if (selectedDoc) {
    const cat = selectedDoc.categoryId ? catMap[selectedDoc.categoryId] : null;
    return (
      <div className="p-4 md:p-6 max-w-4xl">
        <Button variant="ghost" size="sm" className="mb-4 text-slate-500" onClick={() => setSelectedDoc(null)}>
          <ChevronLeft className="h-4 w-4 mr-1" /> Back to Knowledge Base
        </Button>

        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{selectedDoc.title}</h1>
              <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
                {cat && (
                  <Badge variant="outline" style={{ borderColor: cat.color, color: cat.color }}>
                    {cat.name}
                  </Badge>
                )}
                <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />v{selectedDoc.version}</span>
                {selectedDoc.lastEditedBy && (
                  <span className="flex items-center gap-1"><User className="h-3.5 w-3.5" />{selectedDoc.lastEditedBy}</span>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { setEditDoc({ ...selectedDoc }); setEditDocOpen(true); }}>
                <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
              </Button>
              <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700" onClick={() => {
                if (confirm("Delete this SOP document?")) deleteDocument.mutate({ id: selectedDoc.id });
              }}>
                <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
              </Button>
            </div>
          </div>

          <Card>
            <CardContent className="pt-6 prose prose-slate max-w-none">
              <Streamdown>{selectedDoc.content}</Streamdown>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Knowledge Base</h1>
          <p className="text-sm text-slate-500 mt-0.5">Standard Operating Procedures and company policies</p>
        </div>
        <div className="flex gap-2">
          {categories.length === 0 && (
            <Button variant="outline" size="sm" onClick={() => seedSOPs.mutate()} disabled={seedSOPs.isPending}>
              <Sparkles className="h-4 w-4 mr-1" />
              {seedSOPs.isPending ? "Seeding..." : "Seed Template SOPs"}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setCreateCatOpen(true)}>
            <FolderOpen className="h-4 w-4 mr-1" /> New Category
          </Button>
          <Button size="sm" onClick={() => setCreateDocOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> New Document
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
        <Input className="pl-8 h-8 text-sm" placeholder="Search SOPs..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {/* Category pills */}
      {categories.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={selectedCategory === null ? "default" : "outline"}
            size="sm"
            className="h-7 text-xs"
            onClick={() => setSelectedCategory(null)}
          >
            All
          </Button>
          {categories.map((cat: any) => {
            const Icon = CATEGORY_ICONS[cat.icon] || BookOpen;
            return (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.id ? "default" : "outline"}
                size="sm"
                className="h-7 text-xs"
                onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                style={selectedCategory === cat.id ? { backgroundColor: cat.color } : { borderColor: cat.color, color: cat.color }}
              >
                <Icon className="h-3 w-3 mr-1" /> {cat.name}
              </Button>
            );
          })}
        </div>
      )}

      {/* Document grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="animate-pulse"><div className="h-32 bg-slate-100 rounded-lg" /></div>
          ))}
        </div>
      ) : documents.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No documents found</p>
            <p className="text-sm text-slate-400 mt-1">
              {categories.length === 0
                ? "Click \"Seed Template SOPs\" to populate with NZ transport industry templates"
                : "Create a new document or adjust your search filters"
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc: any) => {
            const cat = doc.categoryId ? catMap[doc.categoryId] : null;
            const Icon = cat?.icon ? (CATEGORY_ICONS[cat.icon] || BookOpen) : FileText;
            return (
              <Card
                key={doc.id}
                className="cursor-pointer hover:shadow-md transition-shadow group"
                onClick={() => setSelectedDoc(doc)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: cat?.color ? `${cat.color}20` : "#f1f5f9" }}
                      >
                        <Icon className="h-4 w-4" style={{ color: cat?.color || "#64748b" }} />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-semibold text-slate-800 group-hover:text-blue-600 transition-colors line-clamp-1">
                          {doc.title}
                        </CardTitle>
                        {cat && <p className="text-xs mt-0.5" style={{ color: cat.color }}>{cat.name}</p>}
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] shrink-0">v{doc.version}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-slate-500 line-clamp-3">
                    {doc.content.replace(/[#*`_\[\]]/g, "").substring(0, 150)}...
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Document Dialog */}
      <Dialog open={createDocOpen} onOpenChange={setCreateDocOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>New SOP Document</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={newDoc.title} onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })} placeholder="e.g., Pre-Trip Vehicle Inspection" /></div>
            <div>
              <Label>Category</Label>
              <Select value={String(newDoc.categoryId || "0")} onValueChange={(v) => setNewDoc({ ...newDoc, categoryId: Number(v) })}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">No Category</SelectItem>
                  {categories.map((c: any) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Version</Label><Input value={newDoc.version} onChange={(e) => setNewDoc({ ...newDoc, version: e.target.value })} placeholder="1.0" /></div>
            <div><Label>Content (Markdown)</Label><Textarea value={newDoc.content} onChange={(e) => setNewDoc({ ...newDoc, content: e.target.value })} rows={10} placeholder="Write your SOP content in Markdown..." className="font-mono text-sm" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDocOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!newDoc.title.trim() || !newDoc.content.trim()) { toast.error("Title and content are required"); return; }
              createDocument.mutate({
                title: newDoc.title.trim(),
                content: newDoc.content,
                categoryId: newDoc.categoryId > 0 ? newDoc.categoryId : 1,
                version: newDoc.version || "1.0",
              });
            }} disabled={createDocument.isPending}>
              {createDocument.isPending ? "Creating..." : "Create Document"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Category Dialog */}
      <Dialog open={createCatOpen} onOpenChange={setCreateCatOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>New Category</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Name</Label><Input value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} placeholder="e.g., Safety Procedures" /></div>
            <div><Label>Description</Label><Input value={newCat.description} onChange={(e) => setNewCat({ ...newCat, description: e.target.value })} placeholder="Brief description" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Icon</Label>
                <Select value={newCat.icon} onValueChange={(v) => setNewCat({ ...newCat, icon: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="clipboard-list">Clipboard</SelectItem>
                    <SelectItem value="shield">Shield</SelectItem>
                    <SelectItem value="truck">Truck</SelectItem>
                    <SelectItem value="heart">Heart</SelectItem>
                    <SelectItem value="fuel">Fuel</SelectItem>
                    <SelectItem value="alert-triangle">Alert</SelectItem>
                    <SelectItem value="book-open">Book</SelectItem>
                    <SelectItem value="file-text">Document</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Color</Label><Input type="color" value={newCat.color} onChange={(e) => setNewCat({ ...newCat, color: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateCatOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!newCat.name.trim()) { toast.error("Name is required"); return; }
              createCategory.mutate({ name: newCat.name.trim(), description: newCat.description || undefined, icon: newCat.icon, color: newCat.color });
            }} disabled={createCategory.isPending}>
              {createCategory.isPending ? "Creating..." : "Create Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Document Dialog */}
      <Dialog open={editDocOpen} onOpenChange={setEditDocOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Edit Document</DialogTitle></DialogHeader>
          {editDoc && (
            <div className="space-y-3">
              <div><Label>Title</Label><Input value={editDoc.title} onChange={(e) => setEditDoc({ ...editDoc, title: e.target.value })} /></div>
              <div>
                <Label>Category</Label>
                <Select value={String(editDoc.categoryId || "0")} onValueChange={(v) => setEditDoc({ ...editDoc, categoryId: Number(v) || null })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">No Category</SelectItem>
                    {categories.map((c: any) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Version</Label><Input value={editDoc.version || ""} onChange={(e) => setEditDoc({ ...editDoc, version: e.target.value })} /></div>
              <div><Label>Content (Markdown)</Label><Textarea value={editDoc.content} onChange={(e) => setEditDoc({ ...editDoc, content: e.target.value })} rows={10} className="font-mono text-sm" /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDocOpen(false)}>Cancel</Button>
            <Button onClick={() => {
              if (!editDoc?.title?.trim()) return;
              updateDocument.mutate({
                id: editDoc.id,
                title: editDoc.title.trim(),
                content: editDoc.content,
                categoryId: editDoc.categoryId || undefined,
                version: editDoc.version || undefined,
              });
            }} disabled={updateDocument.isPending}>
              {updateDocument.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
