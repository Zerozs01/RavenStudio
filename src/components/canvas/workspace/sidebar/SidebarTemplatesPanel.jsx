import React, { useState, useMemo, memo } from "react";
import {
  Search,
  LayoutTemplate,
  Sparkles,
  BookOpen,
  Users,
  Compass,
  Bookmark,
  Plus,
  Trash2,
  X,
} from "lucide-react";

const CATEGORIES = [
  { id: "all", label: "All", icon: LayoutTemplate },
  { id: "narrative", label: "Narrative", icon: BookOpen },
  { id: "characters", label: "Characters", icon: Users },
  { id: "world", label: "World", icon: Compass },
  { id: "custom", label: "Custom", icon: Bookmark },
];

const SidebarTemplatesPanel = ({
  templates = [],
  onApplyTemplate,
  onDeleteCustomTemplate,
  onClose,
}) => {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTemplates = useMemo(() => {
    return templates.filter((template) => {
      const matchesCategory =
        selectedCategory === "all" || template.category === selectedCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        template.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        template.tags?.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesCategory && matchesSearch;
    });
  }, [templates, selectedCategory, searchQuery]);

  return (
    <div className="flex flex-col h-full bg-[#0d0f14] border-r border-white/5 select-none w-64 text-gray-300">
      {/* Header */}
      <div className="p-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-amber-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-gray-200">
            World Templates
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-gray-500 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="p-2.5 border-b border-white/5">
        <div className="relative">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาเทมเพลต..."
            className="w-full pl-7 pr-2.5 py-1 text-xs bg-white/5 rounded-lg border border-white/5 text-gray-200 placeholder-gray-500 focus:outline-none focus:border-amber-400/50"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1 mt-2 overflow-x-auto pb-1 custom-scrollbar">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                    : "text-gray-400 hover:text-gray-200 hover:bg-white/5 border border-transparent"
                }`}
              >
                <Icon size={10} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Templates List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 custom-scrollbar">
        {filteredTemplates.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-xs">
            ไม่พบเทมเพลตในหมวดหมู่นี้
          </div>
        ) : (
          filteredTemplates.map((template) => {
            const isCustom = template.category === "custom";

            return (
              <div
                key={template.id}
                className="group p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 hover:border-amber-400/30 transition-all duration-150 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-gray-100 truncate">
                        {template.name}
                      </span>
                      {isCustom && (
                        <span className="px-1 py-0.2 rounded bg-amber-500/20 text-[9px] font-mono text-amber-300">
                          User
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400 line-clamp-2 mt-0.5">
                      {template.description}
                    </p>
                  </div>

                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomTemplate?.(template.id)}
                      className="p-1 rounded text-gray-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="ลบเทมเพลตนี้"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>

                {/* Tags */}
                {template.tags && template.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {template.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-1.5 py-0.2 rounded bg-white/5 text-[9px] font-mono text-gray-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Action button */}
                <button
                  type="button"
                  onClick={() => onApplyTemplate(template)}
                  className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-medium transition-colors cursor-pointer"
                >
                  <Plus size={12} />
                  <span>วางลงบนกระดาน</span>
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default memo(SidebarTemplatesPanel);
