import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';

const CharacterMentionList = forwardRef((props, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectItem = (index) => {
    const item = props.items[index];
    if (item) {
      props.command({ id: item.id, label: item.name });
    }
  };

  const upHandler = () => {
    setSelectedIndex((selectedIndex + props.items.length - 1) % props.items.length);
  };

  const downHandler = () => {
    setSelectedIndex((selectedIndex + 1) % props.items.length);
  };

  const enterHandler = () => {
    selectItem(selectedIndex);
  };

  useEffect(() => setSelectedIndex(0), [props.items]);

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === 'ArrowUp') {
        upHandler();
        return true;
      }
      if (event.key === 'ArrowDown') {
        downHandler();
        return true;
      }
      if (event.key === 'Enter') {
        enterHandler();
        return true;
      }
      return false;
    },
  }));

  if (!props.items || props.items.length === 0) {
    return null;
  }

  return (
    <div className="bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl py-2 min-w-[200px] max-h-[300px] overflow-y-auto custom-scrollbar animate-in fade-in slide-in-from-top-2 duration-200 z-[9999]">
      <div className="px-3 pb-2 mb-1 border-b border-white/5">
        <span className="text-[10px] font-bold text-[#FF8705] uppercase tracking-wider">ตัวละคร</span>
      </div>
      {props.items.map((item, index) => {
        return (
          <button
            key={index}
            onClick={() => selectItem(index)}
            className={`w-full px-3 py-2 flex items-center gap-2 text-left transition-all ${
              index === selectedIndex 
                ? 'bg-[#FF8705]/20 text-[#FF8705] font-bold' 
                : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            {item.avatar ? (
              <img src={item.avatar} alt={item.name} className="w-5 h-5 rounded-full object-cover border border-white/10" />
            ) : (
              <span className="w-5 h-5 rounded-full bg-blue-900/40 text-[9px] flex items-center justify-center text-blue-300">👤</span>
            )}
            <span className="text-sm truncate">{item.name}</span>
          </button>
        );
      })}
    </div>
  );
});

CharacterMentionList.displayName = 'CharacterMentionList';

export default CharacterMentionList;
