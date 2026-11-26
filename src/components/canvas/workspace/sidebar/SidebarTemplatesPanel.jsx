import React, { useState, useMemo, useEffect, memo } from "react";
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
import { useUIStore } from "../../../../stores";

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
  hasSelectedFrame = false,
  selectedFrameLabel = "",
  onSaveSelectedFrameTemplate,
  onClose,
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === "light";

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");

  useEffect(() => {
    if (!hasSelectedFrame) {
      setIsSavingTemplate(false);
    } else if (!isSavingTemplate) {
      setTemplateName(selectedFrameLabel || "My Worldbuilding Template");
    }
  }, [hasSelectedFrame, selectedFrameLabel, isSavingTemplate]);

  const handleSaveSubmit = (e) => {
    e.preventDefault();
    if (!templateName.trim() || !onSaveSelectedFrameTemplate) return;
    onSaveSelectedFrameTemplate(templateName.trim());
    setIsSavingTemplate(false);
  };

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
    <div className={`flex flex-col h-full border-r select-none w-52 transition-colors ${
      isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#252526] border-[#333333] text-gray-300"
    }`}>
     

      {/* Search Input */}
      <div className={`p-2.5 border-b ${isLight ? "border-slate-200" : "border-[#333333]"}`}>
        <div className="relative">
          <Search size={12} className={`absolute left-2.5 top-1/2 -translate-y-1/2 ${isLight ? "text-slate-400" : "text-gray-500"}`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาเทมเพลต..."
            className={`w-full pl-7 pr-2.5 py-1 text-xs rounded-lg border focus:outline-none ${
              isLight
                ? "bg-slate-100 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-amber-500"
                : "bg-white/5 border-white/5 text-gray-200 placeholder-gray-500 focus:border-amber-400/50"
            }`}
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
                    ? isLight
                      ? "bg-amber-100 text-amber-800 border border-amber-300 font-semibold"
                      : "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                    : isLight
                    ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent"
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
          <div className={`text-center py-8 text-xs ${isLight ? "text-slate-400" : "text-gray-500"}`}>
            ไม่พบเทมเพลตในหมวดหมู่นี้
          </div>
        ) : (
          filteredTemplates.map((template) => {
            const isCustom = template.category === "custom";

            return (
              <div
                key={template.id}
                className={`group p-2.5 rounded-xl border transition-all duration-150 flex flex-col gap-2 ${
                  isLight
                    ? "bg-slate-50 hover:bg-slate-100/80 border-slate-200 hover:border-amber-400/50"
                    : "bg-white/[0.03] hover:bg-white/[0.06] border-white/5 hover:border-amber-400/30"
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-semibold truncate ${isLight ? "text-slate-800" : "text-gray-100"}`}>
                        {template.name}
                      </span>
                      {isCustom && (
                        <span className="px-1 py-0.2 rounded bg-amber-500/20 text-[9px] font-mono text-amber-500">
                          User
                        </span>
                      )}
                    </div>
                    <p className={`text-[10px] line-clamp-2 mt-0.5 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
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
                  <span>Apply</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer: Worldbuilding Blueprint Save Action */}
      <div className={`p-2.5 border-t shrink-0 space-y-2 ${
        isLight ? "border-slate-200 bg-slate-50/70" : "border-[#333333] bg-[#1f1f22]"
      }`}>
        <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
          isLight ? "text-amber-600" : "text-amber-400"
        }`}>
          <Sparkles size={11} />
          Worldbuilding Blueprint
        </span>

        {hasSelectedFrame ? (
          isSavingTemplate ? (
            <form onSubmit={handleSaveSubmit} className="space-y-1.5">
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="ตั้งชื่อเทมเพลต..."
                className={`w-full px-2 py-1 text-xs rounded-lg border outline-none ${
                  isLight
                    ? "bg-white border-amber-400 text-slate-800"
                    : "bg-white/10 border-amber-400/50 text-white"
                }`}
                autoFocus
              />
              <div className="flex gap-1.5">
                <button
                  type="submit"
                  className="flex-1 py-1 px-2 rounded-lg bg-amber-400 text-black font-semibold text-[11px] hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  บันทึก
                </button>
                <button
                  type="button"
                  onClick={() => setIsSavingTemplate(false)}
                  className={`py-1 px-2 rounded-lg text-[11px] cursor-pointer ${
                    isLight ? "bg-slate-200 text-slate-700 hover:bg-slate-300" : "bg-white/10 text-gray-300 hover:bg-white/20"
                  }`}
                >
                  ยกเลิก
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTemplateName(selectedFrameLabel || "My Worldbuilding Template");
                setIsSavingTemplate(true);
              }}
              className={`w-full py-1.5 px-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isLight
                  ? "bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-700"
                  : "bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/40 text-amber-300"
              }`}
            >
              <Sparkles size={12} />
              <span>Save as World Template</span>
            </button>
          )
        ) : (
          <p className={`text-[10px] leading-snug ${isLight ? "text-slate-400" : "text-gray-500"}`}>
            เลือก Frame บนกระดานเพื่อบันทึกเป็น Template
          </p>
        )}
      </div>
    </div>
  );
};

export default memo(SidebarTemplatesPanel);
