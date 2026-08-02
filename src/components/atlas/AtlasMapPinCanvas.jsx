import React, { useState, useRef } from "react";
import { MapPin, Plus, Upload, Trash2, Eye, Compass, X, Image as ImageIcon } from "lucide-react";

/**
 * AtlasMapPinCanvas - Interactive World Map Pinning Component
 *
 * Stores pins with normalized percentage coordinates (x %, y %) relative to image container
 * for resolution-independent pin positioning across different screen sizes.
 */
const AtlasMapPinCanvas = ({
  dbPlaces = [],
  saveToVault,
  loadVault,
}) => {
  const [mapImage, setMapImage] = useState(() => {
    return localStorage.getItem("raven_atlas_world_map") || "";
  });
  const [pins, setPins] = useState(() => {
    try {
      const saved = localStorage.getItem("raven_atlas_map_pins");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [activePin, setActivePin] = useState(null);
  const [isPlacingPin, setIsPlacingPin] = useState(false);
  const [newPinName, setNewPinName] = useState("");
  const [newPinDesc, setNewPinDesc] = useState("");
  const [selectedPlaceId, setSelectedPlaceId] = useState("");
  const [tempCoords, setTempCoords] = useState(null);

  const fileInputRef = useRef(null);
  const mapContainerRef = useRef(null);

  const savePinsToStorage = (updatedPins) => {
    setPins(updatedPins);
    localStorage.setItem("raven_atlas_map_pins", JSON.stringify(updatedPins));
  };

  const handleMapUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = String(event.target?.result || "");
      setMapImage(dataUrl);
      localStorage.setItem("raven_atlas_world_map", dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleMapClick = (e) => {
    if (!isPlacingPin || !mapContainerRef.current) return;

    const rect = mapContainerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setTempCoords({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
  };

  const handleConfirmAddPin = () => {
    if (!tempCoords || !newPinName.trim()) return;

    const newPin = {
      id: "pin_" + Date.now(),
      name: newPinName.trim(),
      desc: newPinDesc.trim(),
      placeId: selectedPlaceId || null,
      x: tempCoords.x,
      y: tempCoords.y,
      createdAt: new Date().toISOString(),
    };

    const updated = [...pins, newPin];
    savePinsToStorage(updated);
    setTempCoords(null);
    setNewPinName("");
    setNewPinDesc("");
    setSelectedPlaceId("");
    setIsPlacingPin(false);
  };

  const handleDeletePin = (pinId) => {
    const updated = pins.filter((p) => p.id !== pinId);
    savePinsToStorage(updated);
    if (activePin?.id === pinId) setActivePin(null);
  };

  return (
    <div className="space-y-6">
      {/* Map Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-[#0d1017] border border-[#212638] rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600/10 border border-indigo-500/30 rounded-xl text-indigo-400">
            <Compass size={18} />
          </div>
          <div>
            <h4 className="text-sm font-black text-white uppercase tracking-wider">Interactive World Map</h4>
            <p className="text-[10px] text-gray-400 font-medium">ปักหมุดสถานที่และเชื่อมโยงฉากบนแผนที่โลก</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleMapUpload}
            accept="image/*"
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 bg-[#161b26] border border-[#2b3245] text-gray-300 rounded-xl text-xs font-bold hover:text-white hover:border-indigo-500 transition-all shadow-md"
          >
            <Upload size={14} />
            {mapImage ? "เปลี่ยนรูปแผนที่" : "อัปโหลดแผนที่"}
          </button>

          {mapImage && (
            <button
              onClick={() => setIsPlacingPin(!isPlacingPin)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all shadow-lg ${
                isPlacingPin
                  ? "bg-amber-500 text-black shadow-amber-900/40 animate-pulse"
                  : "bg-indigo-600 text-white shadow-indigo-900/40 hover:bg-indigo-500"
              }`}
            >
              <Plus size={14} />
              {isPlacingPin ? "คลิกบนรูปเพื่อวางหมุด..." : "ปักหมุดใหม่"}
            </button>
          )}
        </div>
      </div>

      {/* Map Display Container */}
      {!mapImage ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-[#212638] bg-[#090b10] rounded-3xl p-16 text-center cursor-pointer hover:border-indigo-500/50 hover:bg-indigo-500/[0.02] transition-all group"
        >
          <div className="w-16 h-16 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-400 group-hover:scale-110 transition-transform">
            <ImageIcon size={32} />
          </div>
          <h4 className="text-base font-black text-white uppercase tracking-wider mb-2">ยังไม่มีรูปภาพแผนที่</h4>
          <p className="text-xs text-gray-400 font-medium max-w-sm mx-auto">
            คลิกที่นี่เพื่ออัปโหลดไฟล์ภาพแผนที่เมือง แผนที่ทวีป หรือแผนที่โลกสำหรับวางหมุดสถานที่
          </p>
        </div>
      ) : (
        <div className="relative overflow-hidden border border-[#212638] rounded-3xl bg-[#050608] shadow-2xl">
          <div
            ref={mapContainerRef}
            onClick={handleMapClick}
            className={`relative w-full overflow-hidden select-none ${
              isPlacingPin ? "cursor-crosshair" : "cursor-default"
            }`}
          >
            <img
              src={mapImage}
              alt="World Map"
              className="w-full h-auto object-contain block max-h-[70vh] mx-auto pointer-events-none"
            />

            {/* Existing Pins */}
            {pins.map((pin) => {
              const placeObj = dbPlaces.find((p) => p.id === pin.placeId);
              const isActive = activePin?.id === pin.id;

              return (
                <div
                  key={pin.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isPlacingPin) setActivePin(pin);
                  }}
                  style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-full cursor-pointer z-10 group"
                >
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border shadow-xl transition-all ${
                      isActive
                        ? "bg-amber-500 border-amber-300 text-black font-black scale-110 ring-4 ring-amber-500/30"
                        : "bg-[#0c0e14]/90 border-indigo-500/50 text-indigo-300 hover:bg-indigo-600 hover:text-white hover:scale-105"
                    }`}
                  >
                    <MapPin size={14} className="shrink-0" />
                    <span className="text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                      {pin.name}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Temp pin placement marker */}
            {tempCoords && (
              <div
                style={{ left: `${tempCoords.x}%`, top: `${tempCoords.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-full z-20 animate-bounce"
              >
                <div className="bg-amber-400 text-black p-2 rounded-full shadow-2xl ring-4 ring-amber-400/40">
                  <MapPin size={18} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Temp Pin Modal Setup */}
      {tempCoords && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#121622] border border-[#262c3e] rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#212638] pb-3">
              <h4 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                <MapPin size={16} className="text-amber-400" />
                ตั้งค่าหมุดใหม่
              </h4>
              <button
                onClick={() => setTempCoords(null)}
                className="p-1 text-gray-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-mono font-bold text-gray-400 block mb-1 uppercase tracking-wider">
                  ชื่อหมุดสถานที่
                </label>
                <input
                  type="text"
                  value={newPinName}
                  onChange={(e) => setNewPinName(e.target.value)}
                  placeholder="เช่น ปราสาทแห่งแสง, ท่าเรือมังกร..."
                  className="w-full bg-[#090b10] border border-[#23293a] rounded-xl p-3 text-xs text-white outline-none focus:border-amber-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-[10px] font-mono font-bold text-gray-400 block mb-1 uppercase tracking-wider">
                  รายละเอียดสถานที่ย่อ
                </label>
                <textarea
                  value={newPinDesc}
                  onChange={(e) => setNewPinDesc(e.target.value)}
                  placeholder="รายละเอียดเพิ่มเติมของสถานที่บนแผนที่..."
                  className="w-full bg-[#090b10] border border-[#23293a] rounded-xl p-3 text-xs text-white outline-none focus:border-amber-500 h-20 resize-none"
                />
              </div>

              {dbPlaces.length > 0 && (
                <div>
                  <label className="text-[10px] font-mono font-bold text-gray-400 block mb-1 uppercase tracking-wider">
                    เชื่อมโยงเข้ากับสถานที่ในนิยาย (Place Profile)
                  </label>
                  <select
                    value={selectedPlaceId}
                    onChange={(e) => setSelectedPlaceId(e.target.value)}
                    className="w-full bg-[#090b10] border border-[#23293a] rounded-xl p-3 text-xs text-white outline-none focus:border-amber-500"
                  >
                    <option value="">-- ไม่เชื่อมโยง --</option>
                    {dbPlaces.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.type || "ไม่ระบุประเภท"})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setTempCoords(null)}
                className="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleConfirmAddPin}
                className="px-5 py-2 bg-amber-500 text-black font-black text-xs rounded-xl shadow-lg shadow-amber-900/30 hover:bg-amber-400"
              >
                บันทึกหมุด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Pin Details Popup */}
      {activePin && (
        <div className="p-5 bg-[#0d1017] border border-[#212638] rounded-2xl flex items-start justify-between gap-4 animate-in fade-in">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono font-bold uppercase rounded-md">
                Pin Location
              </span>
              <h4 className="text-base font-black text-white">{activePin.name}</h4>
            </div>
            {activePin.desc && <p className="text-xs text-gray-300 italic">{activePin.desc}</p>}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleDeletePin(activePin.id)}
              className="p-2 text-red-400 hover:bg-red-500/10 rounded-xl border border-red-500/20 transition-all"
              title="ลบหมุดนี้"
            >
              <Trash2 size={16} />
            </button>
            <button
              onClick={() => setActivePin(null)}
              className="p-2 text-gray-400 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AtlasMapPinCanvas;
