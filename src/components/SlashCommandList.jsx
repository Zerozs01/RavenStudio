import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';

const SlashCommandList = forwardRef((props, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectItem = (index) => {
    const item = props.items[index];
    if (item) {
      props.command(item);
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

  if (props.items.length === 0) {
    return null;
  }

  return (
    <div className="bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl py-2 min-w-[220px] max-h-[300px] overflow-y-auto custom-scrollbar animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="px-3 pb-2 mb-1 border-b border-white/5">
        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Commands</span>
      </div>
      {props.items.map((item, index) => {
        const isActiveBlockMode = item.isActive && props.editor && item.isActive(props.editor);
        return (
          <button
            key={index}
            onClick={() => selectItem(index)}
            className={`w-full px-3 py-2 flex items-center gap-3 text-left transition-all ${
              index === selectedIndex 
                ? 'bg-indigo-600/20 text-white' 
                : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
              index === selectedIndex ? 'bg-indigo-600 text-white' : 'bg-[#252525] text-gray-400'
            }`}>
              {item.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{item.title}</div>
              <div className="text-[10px] text-gray-500 truncate">{item.description}</div>
            </div>
            {isActiveBlockMode && (
              <div className={`shrink-0 flex items-center justify-center pl-2 ${
                index === selectedIndex ? 'text-indigo-400' : 'text-gray-500'
              }`}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
});

SlashCommandList.displayName = 'SlashCommandList';

export default SlashCommandList;
