/**
 * DriverSOPs — Driver-facing SOP / Knowledge Base viewer.
 * Browse categories, search, and read SOPs in a mobile-friendly format.
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import {
  Search,
  ChevronRight,
  ArrowLeft,
  BookOpen,
  Shield,
  Truck,
  FileCheck,
  GraduationCap,
  Wrench,
  Loader2,
  FolderOpen,
} from "lucide-react";

const iconMap: Record<string, React.ElementType> = {
  Shield,
  Truck,
  FileCheck,
  GraduationCap,
  Wrench,
  BookOpen,
};

function getCategoryIcon(iconName?: string | null) {
  if (iconName && iconMap[iconName]) return iconMap[iconName];
  return BookOpen;
}

export default function DriverSOPs() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: categories, isLoading: catsLoading } = trpc.sop.getCategories.useQuery();
  const { data: allDocs, isLoading: docsLoading } = trpc.sop.getDocuments.useQuery({});
  const { data: searchResults, isLoading: searchLoading } = trpc.sop.search.useQuery(
    { query: searchQuery },
    { enabled: searchQuery.length >= 2 }
  );

  // Filter to published docs only
  const publishedDocs = useMemo(() => {
    if (!allDocs) return [];
    return allDocs.filter((d) => d.status === "published" || !d.status);
  }, [allDocs]);

  const selectedDoc = useMemo(() => {
    if (!selectedDocId || !publishedDocs) return null;
    return publishedDocs.find((d) => d.id === selectedDocId) ?? null;
  }, [selectedDocId, publishedDocs]);

  const categoryDocs = useMemo(() => {
    if (!selectedCategoryId || !publishedDocs) return [];
    return publishedDocs.filter((d) => d.categoryId === selectedCategoryId);
  }, [selectedCategoryId, publishedDocs]);

  const selectedCategory = useMemo(() => {
    if (!selectedCategoryId || !categories) return null;
    return categories.find((c) => c.id === selectedCategoryId) ?? null;
  }, [selectedCategoryId, categories]);

  const isSearching = searchQuery.length >= 2;

  // ---- Document View ----
  if (selectedDoc) {
    return (
      <div className="px-4 py-5">
        <button
          onClick={() => setSelectedDocId(null)}
          className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-medium">Back</span>
        </button>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          {/* Document header */}
          <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
            <h1 className="text-lg font-bold text-slate-900 leading-snug">
              {selectedDoc.title}
            </h1>
            {selectedDoc.version && (
              <p className="text-xs text-slate-400 mt-1">Version {selectedDoc.version}</p>
            )}
          </div>

          {/* Document content — render markdown-style */}
          <div className="px-5 py-4">
            <div className="prose prose-sm prose-slate max-w-none
              prose-headings:text-slate-900 prose-headings:font-bold
              prose-h1:text-lg prose-h1:mb-3 prose-h1:mt-6 first:prose-h1:mt-0
              prose-h2:text-base prose-h2:mb-2 prose-h2:mt-5
              prose-h3:text-sm prose-h3:mb-1.5 prose-h3:mt-4
              prose-p:text-slate-600 prose-p:leading-relaxed prose-p:mb-2
              prose-li:text-slate-600 prose-li:leading-relaxed
              prose-strong:text-slate-800
              prose-ul:my-2 prose-ol:my-2
            ">
              <MarkdownRenderer content={selectedDoc.content} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- Category Document List ----
  if (selectedCategoryId && !isSearching) {
    const Icon = getCategoryIcon(selectedCategory?.icon);
    return (
      <div className="px-4 py-5">
        <button
          onClick={() => setSelectedCategoryId(null)}
          className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-medium">All Categories</span>
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: (selectedCategory?.color || "#3b82f6") + "20" }}
          >
            <Icon
              className="w-5 h-5"
              style={{ color: selectedCategory?.color || "#3b82f6" }}
            />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{selectedCategory?.name}</h2>
            <p className="text-xs text-slate-400">{categoryDocs.length} document{categoryDocs.length !== 1 ? "s" : ""}</p>
          </div>
        </div>

        {categoryDocs.length === 0 ? (
          <div className="text-center py-12">
            <FolderOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-400">No documents in this category</p>
          </div>
        ) : (
          <div className="space-y-2">
            {categoryDocs.map((doc) => (
              <button
                key={doc.id}
                onClick={() => setSelectedDocId(doc.id)}
                className="w-full bg-white rounded-xl border border-slate-100 p-4 flex items-center justify-between hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{doc.title}</p>
                  {doc.version && (
                    <p className="text-xs text-slate-400 mt-0.5">v{doc.version}</p>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 ml-2" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ---- Main: Categories + Search ----
  const isLoading = catsLoading || docsLoading;

  return (
    <div className="px-4 py-5">
      <h1 className="text-xl font-bold text-slate-900 mb-1">Knowledge Base</h1>
      <p className="text-sm text-slate-400 mb-5">SOPs and company procedures</p>

      {/* Search bar */}
      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search SOPs..."
          className="w-full h-10 pl-9 pr-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        </div>
      ) : isSearching ? (
        // Search results
        <div>
          <p className="text-xs text-slate-400 mb-3 font-medium">
            {searchLoading ? "Searching..." : `${searchResults?.length || 0} results for "${searchQuery}"`}
          </p>
          {searchLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
            </div>
          ) : !searchResults || searchResults.length === 0 ? (
            <div className="text-center py-12">
              <Search className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No matching documents found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {searchResults.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => {
                    setSelectedDocId(doc.id);
                    setSearchQuery("");
                  }}
                  className="w-full bg-white rounded-xl border border-slate-100 p-4 flex items-center justify-between hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{doc.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {doc.content.slice(0, 80)}...
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 ml-2" />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        // Category grid
        <div>
          {!categories || categories.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">No SOPs available yet</p>
              <p className="text-xs text-slate-300 mt-1">Your manager will add them soon</p>
            </div>
          ) : (
            <div className="space-y-2">
              {categories.map((cat) => {
                const Icon = getCategoryIcon(cat.icon);
                const docCount = publishedDocs.filter((d) => d.categoryId === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className="w-full bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: (cat.color || "#3b82f6") + "20" }}
                    >
                      <Icon
                        className="w-5 h-5"
                        style={{ color: cat.color || "#3b82f6" }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{cat.name}</p>
                      {cat.description && (
                        <p className="text-xs text-slate-400 mt-0.5 truncate">{cat.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs text-slate-400 font-medium">{docCount}</span>
                      <ChevronRight className="w-4 h-4 text-slate-300" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Simple markdown renderer for SOP content.
 * Handles headings, bold, lists, and paragraphs.
 */
function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let key = 0;

  const flushList = () => {
    if (listItems.length > 0 && listType) {
      const Tag = listType;
      elements.push(
        <Tag key={key++}>
          {listItems.map((item, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: inlineFormat(item) }} />
          ))}
        </Tag>
      );
      listItems = [];
      listType = null;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    // Headings
    if (trimmed.startsWith("### ")) {
      flushList();
      elements.push(
        <h3 key={key++} dangerouslySetInnerHTML={{ __html: inlineFormat(trimmed.slice(4)) }} />
      );
    } else if (trimmed.startsWith("## ")) {
      flushList();
      elements.push(
        <h2 key={key++} dangerouslySetInnerHTML={{ __html: inlineFormat(trimmed.slice(3)) }} />
      );
    } else if (trimmed.startsWith("# ")) {
      flushList();
      elements.push(
        <h1 key={key++} dangerouslySetInnerHTML={{ __html: inlineFormat(trimmed.slice(2)) }} />
      );
    }
    // Unordered list
    else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      if (listType !== "ul") {
        flushList();
        listType = "ul";
      }
      listItems.push(trimmed.slice(2));
    }
    // Ordered list
    else if (/^\d+\.\s/.test(trimmed)) {
      if (listType !== "ol") {
        flushList();
        listType = "ol";
      }
      listItems.push(trimmed.replace(/^\d+\.\s/, ""));
    }
    // Empty line
    else if (!trimmed) {
      flushList();
    }
    // Paragraph
    else {
      flushList();
      elements.push(
        <p key={key++} dangerouslySetInnerHTML={{ __html: inlineFormat(trimmed) }} />
      );
    }
  }
  flushList();

  return <>{elements}</>;
}

function inlineFormat(text: string): string {
  // Bold: **text**
  let result = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // Italic: *text* or _text_
  result = result.replace(/\*(.+?)\*/g, "<em>$1</em>");
  result = result.replace(/_(.+?)_/g, "<em>$1</em>");
  return result;
}
