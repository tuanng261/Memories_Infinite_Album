import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Plus, X, Upload, Image as ImageIcon, Settings, Edit2, Trash2, List, Play, Pause, SkipBack, SkipForward, Music } from 'lucide-react';
import localforage from 'localforage';

// --- YOUR PROFILE PICTURE ---
// Replace this URL with your own image URL, or place an image in the src folder and import it
const INITIAL_MEMORIES: any[] = [];

type ItemType = 'month' | 'postcard' | 'decoration';

interface Item {
  id: string;
  type: ItemType;
  x: number;
  y: number;
  z: number;
  rotation: number;
  content?: any;
  scale?: number;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const CHUNK_DEPTH = 3500;

const DECORATIONS = [
  { type: 'image', url: 'https://upload.wikimedia.org/wikipedia/en/5/53/Snoopy_Peanuts.png', scale: 1.2, animate: false },
  { type: 'image', url: 'https://upload.wikimedia.org/wikipedia/en/f/f3/Woodstock.png', scale: 0.8, animate: true },
  // Add lots of bees with different scales so they spawn frequently!
  { type: 'emoji', content: '🐝', scale: 0.8, animate: true },
  { type: 'emoji', content: '🐝', scale: 1.0, animate: true },
  { type: 'emoji', content: '🐝', scale: 1.2, animate: true },
  { type: 'emoji', content: '🐝', scale: 1.5, animate: true },
  { type: 'emoji', content: '🐝', scale: 1.8, animate: true },
  // Other decorations
  { type: 'emoji', content: '🦋', scale: 1.0, animate: true },
  { type: 'emoji', content: '🐞', scale: 0.8, animate: true },
  { type: 'emoji', content: '🌻', scale: 1.2, animate: false },
  { type: 'emoji', content: '🌼', scale: 1.0, animate: false },
  { type: 'emoji', content: '🌷', scale: 1.0, animate: false },
  { type: 'emoji', content: '🍄', scale: 0.9, animate: false },
  { type: 'emoji', content: '🐾', scale: 0.8, animate: false },
  { type: 'emoji', content: '☁️', scale: 1.5, animate: true },
  { type: 'emoji', content: '☀️', scale: 1.5, animate: false },
  { type: 'emoji', content: '🎈', scale: 1.2, animate: true },
  { type: 'emoji', content: '🪁', scale: 1.2, animate: true },
  // Quotes
  { type: 'quote', content: "let's go back home.", scale: 1.2, animate: true },
  { type: 'quote', content: "Can I get a kiss?\n\nAnd can you make it\nlast forever?", scale: 1.0, animate: true },
  { type: 'quote', content: "I said I'm 'bout to go\nto war\n\nAnd I don't know if\nI'ma see you again", scale: 1.0, animate: true },
  { type: 'quote', content: "Take only memories,\nleave only footprints.", scale: 1.0, animate: true },
  { type: 'quote', content: "To travel is to live.", scale: 1.2, animate: true },
  { type: 'quote', content: "Adventure is out there.", scale: 1.2, animate: true },
  { type: 'quote', content: "Collect moments,\nnot things.", scale: 1.0, animate: true },
  { type: 'quote', content: "Not all those who wander\nare lost.", scale: 1.0, animate: true },
];

function generateMonthChunk(
  monthIndex: number, 
  startZ: number, 
  depth: number, 
  customPostcards: any[] = [],
  timelineStart: { month: number, year: number } = { month: 0, year: 2026 }
): Item[] {
  const items: Item[] = [];
  const date = new Date(timelineStart.year, timelineStart.month + monthIndex, 1);
  const monthName = `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;

  // Month Label
  items.push({
    id: `month-${monthIndex}`,
    type: 'month',
    x: (Math.random() - 0.5) * 200, // Keep it very close to the center horizontally
    y: (Math.random() - 0.5) * 200, // Keep it very close to the center vertically
    z: startZ - 100,
    rotation: (Math.random() - 0.5) * 15, // Gentle rotation
    content: monthName,
    scale: 1
  });

  const monthCustomPostcards = customPostcards.filter(p => {
    if (p.targetYear !== undefined) {
      return p.targetMonth === date.getMonth() && p.targetYear === date.getFullYear();
    }
    // Fallback for old data
    const oldDate = new Date(2026, 0, 1);
    oldDate.setMonth(oldDate.getMonth() + p.monthIndex);
    return oldDate.getMonth() === date.getMonth() && oldDate.getFullYear() === date.getFullYear();
  });

  // Only generate postcards if the user has uploaded them for this month
  monthCustomPostcards.forEach((data, i) => {
    const zProgress = (i + 1) / (monthCustomPostcards.length + 1);
    const itemZ = startZ - (zProgress * depth);
    
    let x = 0;
    let y = 0;
    let validPosition = false;
    let attempts = 0;
    const MIN_DISTANCE = 600;

    while (!validPosition && attempts < 50) {
      x = (Math.random() - 0.5) * 2500;
      y = (Math.random() - 0.5) * 1500;
      validPosition = true;

      for (const existingItem of items) {
        const dx = existingItem.x - x;
        const dy = existingItem.y - y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < MIN_DISTANCE) {
          validPosition = false;
          break;
        }
      }
      attempts++;
    }

    items.push({
      id: `item-${monthIndex}-${data.id || i}`,
      type: 'postcard',
      x,
      y,
      z: itemZ,
      rotation: (Math.random() - 0.5) * 45,
      content: { ...data },
      scale: 1.5 + Math.random() * 0.5
    });
  });

  // Add decorations
  const numDecorations = 20 + Math.floor(Math.random() * 10); // 20 to 30 decorations per month
  for (let i = 0; i < numDecorations; i++) {
    const dec = DECORATIONS[Math.floor(Math.random() * DECORATIONS.length)];
    
    let decX = 0;
    let decY = 0;
    let validPosition = false;
    let attempts = 0;

    while (!validPosition && attempts < 50) {
      // Distribute decorations widely
      decX = (Math.random() - 0.5) * 6000;
      decY = (Math.random() - 0.5) * 4000;
      
      // Push decorations away from the center so they don't block postcards and text
      if (Math.abs(decX) < 1500 && Math.abs(decY) < 1000) {
        if (Math.random() > 0.5) {
          decX = decX > 0 ? decX + 1500 : decX - 1500;
        } else {
          decY = decY > 0 ? decY + 1000 : decY - 1000;
        }
      }

      validPosition = true;
      for (const existingItem of items) {
        const dx = existingItem.x - decX;
        const dy = existingItem.y - decY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Keep decorations away from each other (800px), month text (1200px), and postcards (600px)
        const requiredDistance = existingItem.type === 'decoration' ? 800 : (existingItem.type === 'month' ? 1200 : 600);
        
        if (distance < requiredDistance) {
          validPosition = false;
          break;
        }
      }
      attempts++;
    }

    items.push({
      id: `dec-${monthIndex}-${i}`,
      type: 'decoration',
      x: decX,
      y: decY,
      z: startZ - (Math.random() * depth),
      rotation: (Math.random() - 0.5) * 60,
      content: dec,
      scale: dec.scale * (0.6 + Math.random() * 0.6)
    });
  }

  return items;
}

function Postcard({ item, baseStyle, onEdit, onDelete }: { item: any, baseStyle: React.CSSProperties, onEdit: (item: any) => void, onDelete: (id: string) => void, key?: any }) {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div style={baseStyle} className="w-[480px] h-[320px] pointer-events-none">
      <motion.div 
        drag
        dragMomentum={false}
        onTap={(e) => {
          setIsFlipped(!isFlipped);
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full h-full pointer-events-auto relative cursor-grab active:cursor-grabbing"
      >
        {/* Back - Text Card */}
      <motion.div 
        className="absolute inset-0 bg-[#f5f0e8] p-5 rounded-sm shadow-md border border-black/5 flex flex-col"
        initial={false}
        animate={{
          rotate: isFlipped ? 0 : 2,
          x: isFlipped ? 0 : 15,
          y: isFlipped ? 0 : 15,
          scale: isFlipped ? 1 : 0.98,
          zIndex: isFlipped ? 10 : 0,
        }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
      >
        {/* Action Buttons */}
        <div className="absolute bottom-4 left-4 flex gap-2 z-20">
          <button 
            onPointerDown={(e) => { e.stopPropagation(); onEdit(item.content); }} 
            className="p-2 bg-black/5 rounded-full hover:bg-black/10 transition-colors"
            title="Edit Postcard"
          >
            <Edit2 className="w-4 h-4 text-[#718076]" />
          </button>
          <button 
            onPointerDown={(e) => { e.stopPropagation(); onDelete(item.content.id); }} 
            className="p-2 bg-red-500/10 rounded-full hover:bg-red-500/20 transition-colors"
            title="Delete Postcard"
          >
            <Trash2 className="w-4 h-4 text-red-600" />
          </button>
        </div>

        {/* Header */}
        <div className="flex justify-between items-start border-b border-[#d1d5db] pb-2 mb-3 shrink-0">
          <h3 className="font-serif text-2xl text-[#718076] tracking-widest m-0 leading-none">POSTCARD</h3>
          {/* Stamp */}
          <div className="w-10 h-12 border-2 border-[#9ca3af] p-1 flex items-center justify-center opacity-70 rotate-3 shrink-0">
            <div className="w-full h-full border border-dashed border-[#9ca3af] flex items-center justify-center">
              <span className="font-sans text-[5px] text-[#9ca3af] text-center leading-tight uppercase tracking-widest">Place<br/>Stamp<br/>Here</span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 gap-4 min-h-0">
          {/* Left Col: Note */}
          <div className="flex-1 flex flex-col min-w-0 pr-2">
            <p className="font-sans text-[9px] font-bold text-[#718076] tracking-widest uppercase mb-2 shrink-0 truncate">{item.content.greeting}</p>
            <div className="flex-1 overflow-hidden">
              <p className="font-handwriting text-[16px] text-black/80 leading-relaxed line-clamp-6 break-words">
                {item.content.note}
              </p>
            </div>
            <p className="font-handwriting text-base text-[#718076] mt-2 shrink-0 truncate">{item.content.date}</p>
          </div>

          {/* Vertical Divider */}
          <div className="w-[1px] bg-[#d1d5db] h-full shrink-0"></div>

          {/* Right Col: Address */}
          <div className="flex-1 flex flex-col justify-end gap-4 pb-2 pl-2 min-w-0">
            <div className="relative border-b border-[#d1d5db] w-full shrink-0">
              <span className="absolute -top-3 left-0 font-sans text-[7px] font-bold text-[#9ca3af] tracking-wider uppercase">To:</span>
              <span className="font-handwriting text-lg text-black/80 pl-6 block truncate">{item.content.toName}</span>
            </div>
            <div className="relative border-b border-[#d1d5db] w-full shrink-0">
              <span className="absolute -top-3 left-0 font-sans text-[7px] font-bold text-[#9ca3af] tracking-wider uppercase">From:</span>
              <span className="font-handwriting text-lg text-black/80 pl-10 block truncate">{item.content.fromName}</span>
            </div>
            <div className="relative border-b border-[#d1d5db] w-full mt-2 shrink-0">
              <span className="absolute -top-3 left-0 font-sans text-[7px] font-bold text-[#9ca3af] tracking-wider uppercase">Address:</span>
            </div>
            <div className="border-b border-[#d1d5db] w-full mt-1 shrink-0"></div>
          </div>
        </div>
      </motion.div>

      {/* Front - Photo Card */}
      <motion.div
        className="absolute inset-0 bg-[#f5f0e8] p-3 rounded-sm shadow-md border border-black/5"
        initial={false}
        animate={{
          rotate: isFlipped ? -12 : -3,
          x: isFlipped ? -60 : 0,
          y: isFlipped ? -40 : 0,
          opacity: isFlipped ? 0 : 1,
          zIndex: isFlipped ? 0 : 10,
        }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
      >
        <div className="w-full h-full relative overflow-hidden rounded-sm">
          <img src={item.content.imageUrl} alt={item.content.location} className="w-full h-full object-cover saturate-110" loading="lazy" referrerPolicy="no-referrer" />
          
          {/* Action Buttons on Front */}
          <div className="absolute top-3 right-3 flex gap-2 z-30">
            <button 
              onPointerDown={(e) => { e.stopPropagation(); onEdit(item.content); }} 
              className="p-2 bg-black/40 backdrop-blur-sm rounded-full hover:bg-black/60 transition-colors border border-white/20 shadow-lg"
              title="Edit Postcard"
            >
              <Edit2 className="w-4 h-4 text-white" />
            </button>
            <button 
              onPointerDown={(e) => { e.stopPropagation(); onDelete(item.content.id); }} 
              className="p-2 bg-red-500/80 backdrop-blur-sm rounded-full hover:bg-red-600 transition-colors border border-white/20 shadow-lg"
              title="Delete Postcard"
            >
              <Trash2 className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* Overlay Text */}
          <div className="absolute bottom-0 left-0 w-full p-5 bg-gradient-to-t from-black/60 via-black/20 to-transparent pointer-events-none">
            <p className="font-serif italic text-xl text-white/90 drop-shadow-md truncate">{item.content.subLocation}</p>
            <h3 className="font-serif text-5xl font-bold text-white drop-shadow-lg tracking-wider uppercase leading-none mt-1 truncate">{item.content.location}</h3>
            <p className="font-sans text-[10px] font-bold text-white/80 tracking-[0.2em] uppercase mt-2 drop-shadow-md truncate">{item.content.date}</p>
          </div>
        </div>
      </motion.div>
      </motion.div>
    </div>
  );
}

function UploadModal({ 
  isOpen, 
  onClose, 
  onSave,
  timelineStart,
  timelineEnd,
  initialData
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSave: (data: any) => void,
  timelineStart: { month: number, year: number },
  timelineEnd: { month: number, year: number },
  initialData?: any
}) {
  const availableMonths = [];
  let curr = new Date(timelineStart.year, timelineStart.month, 1);
  const end = new Date(timelineEnd.year, timelineEnd.month, 1);
  while (curr <= end) {
    availableMonths.push({ month: curr.getMonth(), year: curr.getFullYear(), label: `${MONTHS[curr.getMonth()]} ${curr.getFullYear()}` });
    curr.setMonth(curr.getMonth() + 1);
  }

  const [image, setImage] = useState<string | null>(null);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState(0);
  const [location, setLocation] = useState('');
  const [subLocation, setSubLocation] = useState('');
  const [date, setDate] = useState('');
  const [greeting, setGreeting] = useState('');
  const [toName, setToName] = useState('');
  const [fromName, setFromName] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (initialData && isOpen) {
      setImage(initialData.imageUrl);
      const index = availableMonths.findIndex(m => m.month === initialData.targetMonth && m.year === initialData.targetYear);
      if (index !== -1) setSelectedMonthIndex(index);
      setLocation(initialData.location || '');
      setSubLocation(initialData.subLocation || '');
      setDate(initialData.date || '');
      setGreeting(initialData.greeting || '');
      setToName(initialData.toName || '');
      setFromName(initialData.fromName || '');
      setNote(initialData.note || '');
    } else if (isOpen) {
      setImage(null);
      setSelectedMonthIndex(0);
      setLocation('');
      setSubLocation('');
      setDate('');
      setGreeting('');
      setToName('');
      setFromName('');
      setNote('');
    }
  }, [initialData, isOpen, timelineStart, timelineEnd]);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    if (!image) return alert('Please upload an image');
    const selected = availableMonths[selectedMonthIndex];
    onSave({
      id: initialData?.id || Math.random().toString(36).substr(2, 9),
      targetMonth: selected.month,
      targetYear: selected.year,
      location: location || 'UNKNOWN',
      subLocation: subLocation || 'Somewhere',
      date: date || 'TODAY',
      greeting: greeting || `GREETINGS FROM: ${location || 'UNKNOWN'}`,
      toName: toName || 'Friend',
      fromName: fromName || 'Me',
      note: note || 'Wish you were here!',
      imageUrl: image
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#fdfbf7] w-full max-w-2xl rounded-xl shadow-2xl border border-[#d1d5db] overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-4 border-b border-[#d1d5db] bg-[#f5f0e8]">
          <h2 className="font-serif text-2xl text-[#718076] tracking-widest">ADD MEMORY</h2>
          <button onClick={onClose} className="p-2 hover:bg-black/5 rounded-full transition-colors">
            <X className="w-6 h-6 text-[#718076]" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-6">
          {/* Image Upload */}
          <div>
            <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">Photo</label>
            <div className="relative w-full h-48 bg-black/5 border-2 border-dashed border-[#d1d5db] rounded-lg flex flex-col items-center justify-center overflow-hidden group hover:bg-black/10 transition-colors cursor-pointer">
              {image ? (
                <img src={image} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#9ca3af]">
                  <ImageIcon className="w-8 h-8" />
                  <span className="font-sans text-sm font-medium">Click to upload photo</span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">Month</label>
              <select value={selectedMonthIndex} onChange={e => setSelectedMonthIndex(Number(e.target.value))} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]">
                {availableMonths.map((m, i) => <option key={i} value={i}>{m.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">Date</label>
              <input type="text" placeholder="e.g. DECEMBER, 20TH 2024" value={date} onChange={e => setDate(e.target.value)} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">Location (Large)</label>
              <input type="text" placeholder="e.g. ITALY" value={location} onChange={e => setLocation(e.target.value)} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]" />
            </div>
            <div>
              <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">Sub-Location</label>
              <input type="text" placeholder="e.g. Amalfi Coast" value={subLocation} onChange={e => setSubLocation(e.target.value)} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">To</label>
              <input type="text" placeholder="e.g. Mom & Dad" value={toName} onChange={e => setToName(e.target.value)} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]" />
            </div>
            <div>
              <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">From</label>
              <input type="text" placeholder="e.g. Tyler" value={fromName} onChange={e => setFromName(e.target.value)} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]" />
            </div>
          </div>

          <div>
            <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">Greeting</label>
            <input type="text" placeholder="e.g. GREETINGS FROM: ITALY" value={greeting} onChange={e => setGreeting(e.target.value)} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]" />
          </div>

          <div>
            <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">Note</label>
            <textarea placeholder="Write your message here..." value={note} onChange={e => setNote(e.target.value)} rows={4} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-handwriting text-xl focus:outline-none focus:border-[#718076] resize-none"></textarea>
          </div>
        </div>

        <div className="p-4 border-t border-[#d1d5db] bg-[#f5f0e8] flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-2 font-sans text-sm font-bold text-[#718076] hover:bg-black/5 rounded-md transition-colors">CANCEL</button>
          <button onClick={handleSave} className="px-6 py-2 font-sans text-sm font-bold text-white bg-[#718076] hover:bg-[#5a665e] rounded-md transition-colors flex items-center gap-2">
            <Upload className="w-4 h-4" />
            SAVE MEMORY
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingsModal({ 
  isOpen, 
  onClose, 
  start, 
  end, 
  onSave 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  start: { month: number, year: number }, 
  end: { month: number, year: number }, 
  onSave: (start: { month: number, year: number }, end: { month: number, year: number }) => void 
}) {
  const [startMonth, setStartMonth] = useState(start.month);
  const [startYear, setStartYear] = useState(start.year);
  const [endMonth, setEndMonth] = useState(end.month);
  const [endYear, setEndYear] = useState(end.year);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({ month: startMonth, year: startYear }, { month: endMonth, year: endYear });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#fdfbf7] w-full max-w-md rounded-xl shadow-2xl border border-[#d1d5db] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-4 border-b border-[#d1d5db] bg-[#f5f0e8]">
          <h2 className="font-serif text-xl text-[#718076] tracking-widest">TIMELINE SETTINGS</h2>
          <button onClick={onClose} className="p-2 hover:bg-black/5 rounded-full transition-colors">
            <X className="w-5 h-5 text-[#718076]" />
          </button>
        </div>
        <div className="p-6 flex flex-col gap-6">
          <div>
            <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">Start Date</label>
            <div className="grid grid-cols-2 gap-2">
              <select value={startMonth} onChange={e => setStartMonth(Number(e.target.value))} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]">
                {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
              <input type="number" value={startYear} onChange={e => setStartYear(Number(e.target.value))} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]" />
            </div>
          </div>
          <div>
            <label className="block font-sans text-xs font-bold text-[#718076] tracking-widest uppercase mb-2">End Date</label>
            <div className="grid grid-cols-2 gap-2">
              <select value={endMonth} onChange={e => setEndMonth(Number(e.target.value))} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]">
                {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
              <input type="number" value={endYear} onChange={e => setEndYear(Number(e.target.value))} className="w-full p-2 bg-white border border-[#d1d5db] rounded-md font-sans focus:outline-none focus:border-[#718076]" />
            </div>
          </div>
        </div>
        <div className="p-4 border-t border-[#d1d5db] bg-[#f5f0e8] flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 font-sans text-sm font-bold text-[#718076] hover:bg-black/5 rounded-md transition-colors">CANCEL</button>
          <button onClick={handleSave} className="px-4 py-2 font-sans text-sm font-bold text-white bg-[#718076] hover:bg-[#5a665e] rounded-md transition-colors">SAVE</button>
        </div>
      </div>
    </div>
  );
}

function ManageModal({ 
  isOpen, 
  onClose, 
  postcards, 
  onEdit, 
  onDelete 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  postcards: any[], 
  onEdit: (item: any) => void, 
  onDelete: (id: string) => void 
}) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#fdfbf7] w-full max-w-3xl rounded-xl shadow-2xl border border-[#d1d5db] overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-4 border-b border-[#d1d5db] bg-[#f5f0e8]">
          <h2 className="font-serif text-2xl text-[#718076] tracking-widest">MANAGE MEMORIES</h2>
          <button onClick={onClose} className="p-2 hover:bg-black/5 rounded-full transition-colors">
            <X className="w-6 h-6 text-[#718076]" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-3">
          {postcards.length === 0 && (
            <p className="text-center text-[#9ca3af] font-sans py-8">No memories found.</p>
          )}
          {postcards.map(p => (
            <div key={p.id} className="flex items-center gap-4 p-3 bg-white border border-[#d1d5db] rounded-lg shadow-sm">
              <img src={p.imageUrl} alt={p.location} className="w-16 h-16 object-cover rounded-md" />
              <div className="flex-1 min-w-0">
                <h4 className="font-sans font-bold text-[#718076] truncate">{p.location}</h4>
                <p className="font-sans text-xs text-[#9ca3af] truncate">{p.date} • {p.subLocation}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { onEdit(p); onClose(); }} className="p-2 bg-black/5 rounded-full hover:bg-black/10 transition-colors">
                  <Edit2 className="w-4 h-4 text-[#718076]" />
                </button>
                <button onClick={() => onDelete(p.id)} className="p-2 bg-red-500/10 rounded-full hover:bg-red-500/20 transition-colors">
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [cameraZ, setCameraZ] = useState(0);
  const targetCameraZ = useRef(0);
  
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const targetPan = useRef({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });

  const [items, setItems] = useState<Item[]>([]);
  const generatedMonths = useRef<Set<number>>(new Set());
  const [autoFly, setAutoFly] = useState(false);

  const [customPostcards, setCustomPostcards] = useState<any[]>(INITIAL_MEMORIES);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Load custom postcards from localforage on mount
  useEffect(() => {
    localforage.getItem('customPostcards').then((saved: any) => {
      if (saved && Array.isArray(saved) && saved.length > 0) {
        setCustomPostcards(saved);
      }
    }).catch(err => console.error("Error loading memories:", err));
  }, []);

  const [timelineStart, setTimelineStart] = useState(() => {
    const saved = localStorage.getItem('timelineStart');
    return saved ? JSON.parse(saved) : { month: 0, year: 2026 };
  });
  const [timelineEnd, setTimelineEnd] = useState(() => {
    const saved = localStorage.getItem('timelineEnd');
    return saved ? JSON.parse(saved) : { month: 4, year: 2026 };
  });

  const totalMonths = (timelineEnd.year - timelineStart.year) * 12 + (timelineEnd.month - timelineStart.month) + 1;

  const handleDelete = (id: string) => {
    const newPostcards = customPostcards.filter(p => p.id !== id);
    setCustomPostcards(newPostcards);
    localforage.setItem('customPostcards', newPostcards).catch(err => console.error(err));
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  // Regenerate when custom postcards or timeline change
  useEffect(() => {
    generatedMonths.current.clear();
    setItems([]);
    targetCameraZ.current = 0;
    setCameraZ(0);
  }, [customPostcards, timelineStart, timelineEnd]);

  useEffect(() => {
    const currentMonth = Math.floor(cameraZ / CHUNK_DEPTH);
    const monthsToKeep = new Set<number>();
    for (let i = currentMonth - 2; i <= currentMonth + 5; i++) {
      if (i >= 0 && i < totalMonths) monthsToKeep.add(i);
    }

    let newItems: Item[] = [];
    let added = false;

    monthsToKeep.forEach(monthIdx => {
      if (!generatedMonths.current.has(monthIdx)) {
        generatedMonths.current.add(monthIdx);
        newItems = [...newItems, ...generateMonthChunk(monthIdx, -monthIdx * CHUNK_DEPTH, CHUNK_DEPTH, customPostcards, timelineStart)];
        added = true;
      }
    });

    if (added) {
      setItems(prev => [...prev, ...newItems]);
    }
  }, [cameraZ, customPostcards, timelineStart, totalMonths]);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      targetCameraZ.current += e.deltaY * 4;
      const maxZ = (totalMonths - 1) * CHUNK_DEPTH;
      if (targetCameraZ.current < 0) targetCameraZ.current = 0;
      if (targetCameraZ.current > maxZ) targetCameraZ.current = maxZ;
    };

    window.addEventListener('wheel', handleWheel, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
    };
  }, [totalMonths]);

  useEffect(() => {
    let animationFrameId: number;
    const updateCamera = () => {
      if (autoFly) {
        targetCameraZ.current += 12;
        const maxZ = (totalMonths - 1) * CHUNK_DEPTH;
        if (targetCameraZ.current > maxZ) targetCameraZ.current = maxZ;
      }

      setCameraZ(prevZ => {
        const diff = targetCameraZ.current - prevZ;
        if (Math.abs(diff) < 0.1 && !autoFly) return prevZ;
        return prevZ + diff * 0.06;
      });

      setPan(prevPan => {
        const diffX = targetPan.current.x - prevPan.x;
        const diffY = targetPan.current.y - prevPan.y;
        if (Math.abs(diffX) < 0.1 && Math.abs(diffY) < 0.1) {
          return prevPan; // Return previous state to avoid infinite re-renders and object aliasing
        }
        return {
          x: prevPan.x + diffX * 0.15,
          y: prevPan.y + diffY * 0.15
        };
      });

      animationFrameId = requestAnimationFrame(updateCamera);
    };
    updateCamera();
    return () => cancelAnimationFrame(animationFrameId);
  }, [autoFly]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    isDragging.current = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch (err) {}
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return;
    const deltaX = e.clientX - lastPointer.current.x;
    const deltaY = e.clientY - lastPointer.current.y;
    targetPan.current.x += deltaX;
    targetPan.current.y += deltaY;
    lastPointer.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDragging.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch (err) {}
  };

  const visibleItems = items.filter(item => {
    const relativeZ = item.z + cameraZ;
    // Increase the culling range so items don't disappear while still visible
    return relativeZ < 2000 && relativeZ > -11000;
  });

  return (
    <div 
      className="w-screen h-screen overflow-hidden cursor-grab active:cursor-grabbing relative touch-none" 
      style={{ perspective: '1200px' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      
      <div
        className="absolute left-1/2 top-1/2 w-0 h-0 will-change-transform"
        style={{ 
          transformStyle: 'preserve-3d',
          transform: `translate3d(${pan.x}px, ${pan.y}px, ${cameraZ}px)` 
        }}
      >
        {visibleItems.map(item => {
          const relativeZ = item.z + cameraZ;
          const opacity = relativeZ < -7000 ? Math.max(0, 1 - (-7000 - relativeZ) / 3000) : 1;
          
          const baseStyle: React.CSSProperties = {
            transform: `translate3d(${item.x}px, ${item.y}px, ${item.z}px) translate(-50%, -50%) rotate(${item.rotation}deg) scale(${item.scale})`,
            opacity,
            position: 'absolute'
            // Removed willChange: 'transform' because items are static relative to the moving container.
            // Having it on hundreds of items creates too many compositor layers and causes massive lag.
          };

          if (item.type === 'month') {
            return (
              <div key={item.id} style={baseStyle} className="whitespace-nowrap pointer-events-none">
                <h2 
                  data-text={item.content}
                  className="text-8xl md:text-[12rem] font-display text-3d-texture"
                >
                  {item.content}
                </h2>
              </div>
            );
          }

          if (item.type === 'postcard') {
            return <Postcard key={item.id} item={item} baseStyle={baseStyle} onEdit={handleEdit} onDelete={handleDelete} />;
          }

          if (item.type === 'decoration') {
            return (
              <div key={item.id} style={baseStyle} className="pointer-events-none drop-shadow-2xl">
                <div className={item.content.animate ? 'animate-float' : ''}>
                  {item.content.type === 'image' ? (
                    <img 
                      src={item.content.url} 
                      alt="decoration" 
                      className="w-48 h-auto object-contain" 
                      referrerPolicy="no-referrer"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : item.content.type === 'quote' ? (
                    <div 
                      className="font-sans font-bold text-2xl md:text-3xl text-[#dbba75] max-w-md text-left whitespace-pre-wrap drop-shadow-md tracking-wide leading-relaxed" 
                    >
                      {item.content.content}
                    </div>
                  ) : (
                    <div className="text-8xl filter drop-shadow-lg">
                      {item.content.content}
                    </div>
                  )}
                </div>
              </div>
            );
          }

          return null;
        })}
      </div>

      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex gap-4 z-50">
        <button
          className="px-8 py-4 bg-[#fdfbf7]/90 backdrop-blur-md shadow-lg font-typewriter text-[#2c2b27] hover:bg-white transition-all active:scale-95 select-none flex items-center gap-3 border border-[#2c2b27]/10"
          style={{ borderRadius: '255px 15px 225px 15px / 15px 225px 15px 255px' }}
          onPointerDown={(e) => {
            e.preventDefault();
            setAutoFly(true);
          }}
          onPointerUp={() => setAutoFly(false)}
          onPointerLeave={() => setAutoFly(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>
          Hold to Explore
        </button>
      </div>
      
      <div className="fixed top-8 left-8 z-50 pointer-events-none flex items-center gap-4">
        <div>
          <h1 className="text-5xl font-display text-stroke drop-shadow-md tracking-widest uppercase">My Memories</h1>
        </div>
      </div>

      {/* Add Memory Button */}
      <div className="fixed top-8 right-8 z-50 flex gap-4">
        <button
          onClick={() => setIsSettingsOpen(true)}
          className="px-4 py-3 bg-[#fdfbf7]/90 backdrop-blur-md shadow-lg font-sans font-bold text-sm text-[#718076] hover:bg-white transition-all active:scale-95 select-none flex items-center gap-2 border border-[#2c2b27]/10 rounded-full"
          title="Timeline Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
        <button
          onClick={() => setIsManageOpen(true)}
          className="px-4 py-3 bg-[#fdfbf7]/90 backdrop-blur-md shadow-lg font-sans font-bold text-sm text-[#718076] hover:bg-white transition-all active:scale-95 select-none flex items-center gap-2 border border-[#2c2b27]/10 rounded-full"
          title="Manage Memories"
        >
          <List className="w-5 h-5" />
        </button>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-6 py-3 bg-[#fdfbf7]/90 backdrop-blur-md shadow-lg font-sans font-bold text-sm text-[#718076] hover:bg-white transition-all active:scale-95 select-none flex items-center gap-2 border border-[#2c2b27]/10 rounded-full"
        >
          <Plus className="w-5 h-5" />
          ADD MEMORY
        </button>
      </div>

      {/* Music Player */}
      <div 
        className="fixed bottom-8 right-8 z-50 w-[260px] bg-[#fdfbf7]/95 backdrop-blur-sm p-3 shadow-2xl border border-black/10 rotate-2 hover:rotate-0 transition-all duration-300"
        style={{ borderRadius: '255px 15px 225px 15px / 15px 225px 15px 255px' }}
      >
        <div className="flex items-center justify-between mb-2 px-2">
          <span className="font-sans text-[10px] font-bold text-[#718076] tracking-widest uppercase">Now Playing</span>
          <span className="text-sm">🌻</span>
        </div>
        <iframe 
          style={{ borderRadius: '12px' }} 
          src="https://open.spotify.com/embed/track/7KA4W4McWYRpgf0fWsJZWB?utm_source=generator&theme=0" 
          width="100%" 
          height="80" 
          frameBorder="0" 
          allowFullScreen={false} 
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
          loading="lazy"
        ></iframe>
      </div>

      <UploadModal 
        isOpen={isModalOpen} 
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }} 
        timelineStart={timelineStart}
        timelineEnd={timelineEnd}
        initialData={editingItem}
        onSave={(data) => {
          let newPostcards;
          if (editingItem) {
            newPostcards = customPostcards.map(p => p.id === data.id ? data : p);
          } else {
            newPostcards = [...customPostcards, data];
          }
          setCustomPostcards(newPostcards);
          localforage.setItem('customPostcards', newPostcards).catch(err => console.error(err));
          setEditingItem(null);
        }} 
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        start={timelineStart}
        end={timelineEnd}
        onSave={(newStart, newEnd) => {
          setTimelineStart(newStart);
          setTimelineEnd(newEnd);
          localStorage.setItem('timelineStart', JSON.stringify(newStart));
          localStorage.setItem('timelineEnd', JSON.stringify(newEnd));
        }}
      />

      <ManageModal
        isOpen={isManageOpen}
        onClose={() => setIsManageOpen(false)}
        postcards={customPostcards}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
}
