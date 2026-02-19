import React from "react";
import {
  Book,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  Hash,
  Home,
  Layers,
  MapPin,
  Network,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  Wind,
} from "lucide-react";
import { NavItem } from "../ui";

const AppSidebar = ({
  isSidebarOpen,
  setSidebarOpen,
  activeTab,
  handleTabSwitch,
  currentDoc,
}) => {
  return (
    <nav
      className={`${isSidebarOpen ? "w-48" : "w-16"} bg-[#0a0a0a] border-r border-[#1a1a1a] flex flex-col transition-all duration-300 z-30 shadow-2xl`}
    >
      <div
        className={`p-4 border-b border-[#1a1a1a] flex items-center ${isSidebarOpen ? "justify-between" : "justify-center"} transition-all`}
      >
        {isSidebarOpen ? (
          <>
            <span className="font-black tracking-widest text-xs text-white italic uppercase">
              RAVENSTUDIO
            </span>
            <button
              onClick={() => setSidebarOpen(false)}
              className="bg-indigo-600 text-white p-1.5 rounded-lg hover:bg-indigo-500 shadow-[0_0_15px_rgba(79,70,229,0.5)] transition-all transform hover:scale-105"
            >
              <ChevronLeft size={14} />
            </button>
          </>
        ) : (
          <button
            onClick={() => setSidebarOpen(true)}
            className="bg-[#111] text-indigo-500 border border-indigo-900/30 p-2 rounded-lg hover:bg-indigo-600 hover:text-white hover:border-indigo-500 shadow-lg transition-all transform hover:scale-110"
          >
            <ChevronRight size={18} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="py-2">
          <NavItem
            icon={<Home size={18} />}
            label="Home"
            active={activeTab === "home"}
            onClick={() => handleTabSwitch("home")}
            isOpen={isSidebarOpen}
          />
          <NavItem
            icon={<Network size={18} />}
            label="Canvas"
            active={activeTab === "canvas"}
            onClick={() => handleTabSwitch("canvas")}
            isOpen={isSidebarOpen}
          />
          <NavItem
            icon={<FileSearch size={18} />}
            label="Research"
            active={activeTab === "research"}
            onClick={() => handleTabSwitch("research")}
            isOpen={isSidebarOpen}
          />
          <NavItem
            icon={<Hash size={18} />}
            label="Tags"
            active={activeTab === "tags"}
            onClick={() => handleTabSwitch("tags")}
            isOpen={isSidebarOpen}
          />
          {currentDoc && (
            <NavItem
              icon={<Layers size={18} />}
              label="Writer"
              active={activeTab === "writing"}
              onClick={() => handleTabSwitch("writing")}
              isOpen={isSidebarOpen}
            />
          )}
          <NavItem
            icon={<MapPin size={18} />}
            label="Places"
            active={activeTab === "places"}
            onClick={() => handleTabSwitch("places")}
            isOpen={isSidebarOpen}
          />
          <NavItem
            icon={<Users size={18} />}
            label="Characters"
            active={activeTab === "characters"}
            onClick={() => handleTabSwitch("characters")}
            isOpen={isSidebarOpen}
          />
          <NavItem
            icon={<Book size={18} />}
            label="Archive"
            active={activeTab === "library"}
            onClick={() => handleTabSwitch("library")}
            isOpen={isSidebarOpen}
          />
          <NavItem
            icon={<Wind size={18} />}
            label="Atlas"
            active={activeTab === "atlas_page"}
            onClick={() => handleTabSwitch("atlas_page")}
            isOpen={isSidebarOpen}
          />
          <div className="mt-4 border-t border-[#1a1a1a] pt-4">
            <NavItem
              icon={<Trash2 size={18} />}
              label="Trash"
              active={activeTab === "trash"}
              onClick={() => handleTabSwitch("trash")}
              isOpen={isSidebarOpen}
            />
          </div>
        </div>
      </div>

      <div className="border-t border-[#1a1a1a] bg-[#0b0b0b] p-1.5">
        <button
          onClick={() => handleTabSwitch("settings")}
          className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 transition-all ${
            activeTab === "settings"
              ? "bg-[#171717] text-white border border-indigo-500/60"
              : "text-gray-500 hover:text-gray-200 hover:bg-[#131313] border border-transparent"
          }`}
          title="Settings"
        >
          <Settings
            size={16}
            className={activeTab === "settings" ? "text-indigo-400" : "text-gray-500"}
          />
          {isSidebarOpen && (
            <span className="text-[12px] font-black uppercase tracking-[0.18em]">Settings</span>
          )}
        </button>
      </div>

      <div className="p-4 border-t border-[#1a1a1a] bg-[#080808]">
        <div className="flex items-center gap-2 opacity-50 justify-center">
          <ShieldCheck size={14} className="text-green-600" />
          {isSidebarOpen && (
            <span className="text-[8px] font-mono uppercase text-green-700">AES-256 SECURED</span>
          )}
        </div>
      </div>
    </nav>
  );
};

export default AppSidebar;
