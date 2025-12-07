import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Camera, Check, Pen, Plus, Trash2, GripVertical, Lock, Key, X, Package, Loader2, WifiOff, Cloud, AlertCircle, Upload, Tag, PlusCircle, Move, ShoppingCart, Minus, Receipt, Clock, CheckCircle, FileText, ShoppingBag, User, DollarSign, Filter, CreditCard, ShoppingBasket, MapPin, Settings, Info, Phone, Map, Globe, Square, CheckSquare, RefreshCcw, Users, Layers, MinusCircle, AlertTriangle, XCircle } from 'lucide-react';

// --- FIREBASE IMPORTS ---
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { 
  getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, 
  onSnapshot, query, orderBy, setDoc, writeBatch, serverTimestamp, increment, getDoc, deleteField 
} from 'firebase/firestore';

// --- CẤU HÌNH FIREBASE ---
const manualConfig = {
  apiKey: "AIzaSyARqgypLgur5Li1spGnr4XE7Slu_7F4P0s",
  authDomain: "menu-3db16.firebaseapp.com",
  projectId: "menu-3db16",
  storageBucket: "menu-3db16.firebasestorage.app",
  messagingSenderId: "931044313538",
  appId: "1:931044313538:web:278ba45aa1947680be2e5b"
};

const isEnvAvailable = typeof __firebase_config !== 'undefined';
const firebaseConfig = isEnvAvailable 
  ? JSON.parse(__firebase_config) 
  : (manualConfig.apiKey !== "YOUR_API_KEY" ? manualConfig : null);

const appId = typeof __app_id !== 'undefined' ? __app_id : 'my-food-menu';

let db, auth;
if (firebaseConfig) {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (e) {
    console.error("Firebase init error:", e);
  }
}

// --- HELPER: XỬ LÝ NGÀY THÁNG AN TOÀN ---
const safeDate = (timestamp) => {
  if (!timestamp) return '---';
  if (timestamp.toDate && typeof timestamp.toDate === 'function') {
    return new Date(timestamp.toDate()).toLocaleString('vi-VN');
  }
  const d = new Date(timestamp);
  return !isNaN(d.getTime()) ? d.toLocaleString('vi-VN') : '---';
};

// Dữ liệu mẫu
const defaultOrderOptions = [
  { id: 't1', label: 'Bàn 1', requiredFields: [] },
  { id: 't2', label: 'Bàn 2', requiredFields: [] },
  { id: 't3', label: 'Mang về', requiredFields: [] },
  { id: 't4', label: 'Ship hàng', requiredFields: ['Số điện thoại', 'Địa chỉ'] }
];

const initialDataSeed = [
  {
    id: "1",
    name: "Cà Phê Sữa Đá",
    categories: ["Cà Phê"], 
    image: "https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?q=80&w=1000&auto=format&fit=crop",
    quantity: 4,
    description: "Hương vị cà phê đậm đà kết hợp sữa đặc truyền thống.",
    sizes: [{ name: "S", price: 25000 }, { name: "M", price: 30000 }, { name: "L", price: 35000 }],
    order: 1
  },
  {
    id: "2",
    name: "Bánh Mì Pate",
    categories: ["Đồ Ăn"], 
    image: "https://images.unsplash.com/photo-1541544744-378ca6f0408c?q=80&w=1000&auto=format&fit=crop",
    quantity: 10,
    description: "Bánh mì giòn rụm với pate gan nhà làm thơm béo.",
    sizes: [{ name: "Tiêu chuẩn", price: 20000 }, { name: "Đặc biệt", price: 35000 }],
    order: 2
  }
];

// --- CÁC COMPONENT CON ---

// --- NEW COMPONENT: MODAL XÁC NHẬN XÓA NÂNG CAO ---
const DeleteConfirmModal = ({ count, onConfirm, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[110] p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
        {/* Header Modal */}
        <div className="bg-red-50 p-6 border-b border-red-100 flex items-center gap-3">
          <div className="bg-red-100 p-2 rounded-full">
            <AlertTriangle className="text-red-600" size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">Xác nhận xóa {count} đơn hàng</h3>
            <p className="text-sm text-gray-500">Chọn phương thức xử lý kho hàng</p>
          </div>
        </div>

        {/* Body Modal: Các lựa chọn */}
        <div className="p-6 space-y-3">
          <button 
            onClick={() => onConfirm('RESTOCK')}
            className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-green-500 hover:bg-green-50 group transition-all"
          >
            <div className="flex items-center gap-3">
              <RefreshCcw className="text-gray-400 group-hover:text-green-600" />
              <div className="text-left">
                <div className="font-semibold text-gray-700 group-hover:text-green-700">Hoàn đơn (Trả kho)</div>
                <div className="text-xs text-gray-400">Đơn khách hủy/đổi ý. Hàng trả lại kệ.</div>
              </div>
            </div>
            <div className="w-4 h-4 rounded-full border border-gray-300 group-hover:border-green-500 group-hover:bg-green-500"></div>
          </button>

          <button 
            onClick={() => onConfirm('NO_RESTOCK')}
            className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-red-500 hover:bg-red-50 group transition-all"
          >
            <div className="flex items-center gap-3">
              <Trash2 className="text-gray-400 group-hover:text-red-600" />
              <div className="text-left">
                <div className="font-semibold text-gray-700 group-hover:text-red-700">Không hoàn đơn (Hủy hàng)</div>
                <div className="text-xs text-gray-400">Hàng hỏng/làm sai/đổ vỡ. Trừ luôn tồn kho.</div>
              </div>
            </div>
            <div className="w-4 h-4 rounded-full border border-gray-300 group-hover:border-red-500 group-hover:bg-red-500"></div>
          </button>
        </div>

        {/* Footer Modal: Nút Thoát */}
        <div className="p-4 bg-gray-50 flex justify-end">
          <button 
            onClick={onClose}
            className="flex items-center gap-2 px-5 py-2.5 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 font-medium shadow-sm"
          >
            <XCircle size={18} />
            Thoát (Không xóa)
          </button>
        </div>
      </div>
    </div>
  );
};


const ShoppingBagIcon = ({ count, onClick }) => (
  <div className="fixed bottom-6 right-6 z-40 animate-in slide-in-from-bottom duration-500">
    <button onClick={onClick} className="bg-gradient-to-r from-orange-500 to-red-600 text-white p-4 rounded-full shadow-2xl hover:shadow-orange-300 transition-all transform hover:scale-110 flex items-center justify-center relative active:scale-95">
      <ShoppingCart size={28} />
      {count > 0 && <span className="absolute -top-2 -right-2 bg-white text-orange-600 text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full border-2 border-orange-100 shadow-sm animate-bounce">{count}</span>}
    </button>
  </div>
);

const InternalNote = ({ note, onSave, placeholder }) => {
  const [val, setVal] = useState(note || "");
  const [isEditing, setIsEditing] = useState(false);
  useEffect(() => setVal(note || ""), [note]);
  const handleSave = () => { onSave(val); setIsEditing(false); };
  return (
    <div className="mt-2 pt-1">
       {isEditing ? (
         <div className="flex gap-2 items-center">
            <input value={val} onChange={e => setVal(e.target.value)} className="flex-1 text-xs bg-transparent border-b border-gray-400 px-1 py-1 outline-none text-gray-900 placeholder-gray-500 focus:border-blue-600" placeholder={placeholder} autoFocus />
            <button onClick={handleSave} className="text-blue-600 hover:text-blue-800"><Check size={16}/></button>
            <button onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-gray-600"><X size={16}/></button>
         </div>
       ) : (
         <div onClick={() => setIsEditing(true)} className="text-xs text-gray-500 italic cursor-pointer flex items-center hover:text-blue-600 transition-colors group/note">
            <Pen size={10} className="mr-1.5 opacity-50 group-hover/note:opacity-100"/> {val || <span className="opacity-50 border-b border-dashed border-gray-300">{placeholder}</span>}
         </div>
       )}
    </div>
  )
};

const FlyingItem = ({ startRect, targetRect, onComplete, image }) => {
  const [style, setStyle] = useState({ position: 'fixed', top: startRect.top, left: startRect.left, width: startRect.width, height: startRect.height, opacity: 1, zIndex: 9999, transition: 'all 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)', borderRadius: '50%', pointerEvents: 'none', backgroundImage: `url(${image})`, backgroundSize: 'cover' });
  useEffect(() => { requestAnimationFrame(() => { setStyle(prev => ({ ...prev, top: targetRect.top + 10, left: targetRect.left + 10, width: 20, height: 20, opacity: 0.5 })); }); const timer = setTimeout(onComplete, 800); return () => clearTimeout(timer); }, []);
  return <div style={style} className="shadow-xl border-2 border-white"></div>;
};

const ItemDetailModal = ({ data, onClose, onConfirm }) => {
  const { item, size } = data;
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const imageRef = useRef(null);
  if (!item || !size) return null;
  const price = size.price || 0; const total = price * quantity; const maxStock = item.quantity || 0; const isOutOfStock = maxStock <= 0;
  const handleConfirm = () => { if (quantity > maxStock) { alert(`Xin lỗi, chỉ còn ${maxStock} phần cho món này.`); return; } const rect = imageRef.current ? imageRef.current.getBoundingClientRect() : null; onConfirm({ ...item, sizeName: size.name, price: price, quantity, note }, rect); };
  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 relative max-h-[85vh]">
        <button onClick={onClose} className="absolute top-2 right-2 z-10 bg-black/40 text-white p-1.5 rounded-full hover:bg-black/60 transition-colors backdrop-blur"><X size={18}/></button>
        <div className="relative h-40 bg-gray-100 shrink-0"><img ref={imageRef} src={item.image} alt={item.name} className="w-full h-full object-cover" /><div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 to-transparent p-4 pt-8"><h3 className="text-xl font-bold text-white shadow-sm leading-tight line-clamp-1">{item.name}</h3></div></div>
        <div className="p-4 flex-1 overflow-y-auto custom-scrollbar">
          <div className="flex justify-between items-center mb-4"><span className="bg-orange-50 text-orange-700 px-3 py-1 rounded-lg text-sm font-bold border border-orange-100">Size {size.name}</span><span className="text-xl font-bold text-gray-800">{price.toLocaleString('vi-VN')} đ</span></div>
          {maxStock < 5 && (<div className="mb-2 text-red-500 text-xs font-bold flex items-center"><AlertCircle size={12} className="mr-1"/>{maxStock <= 0 ? "Đã hết hàng" : `Chỉ còn ${maxStock} phần`}</div>)}
          <div className="mb-4"><div className="flex items-center justify-between bg-gray-100 rounded-lg p-1.5 border border-gray-200"><button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-14 h-14 flex items-center justify-center bg-black text-white rounded-md shadow-sm hover:bg-gray-800 active:scale-95 disabled:opacity-50 transition-all" disabled={quantity <= 1}><Minus size={24} strokeWidth={2.5} color="white"/></button><span className="font-bold text-2xl w-14 text-center text-gray-800">{quantity}</span><button onClick={() => setQuantity(q => Math.min(maxStock, q + 1))} className="w-14 h-14 flex items-center justify-center bg-black text-white rounded-md shadow-sm hover:bg-gray-800 active:scale-95 transition-all disabled:opacity-50" disabled={quantity >= maxStock}><Plus size={24} strokeWidth={2.5} color="white"/></button></div></div>
          <div className="mb-1"><label className="block text-xs font-bold text-gray-500 mb-1.5 flex items-center uppercase tracking-wide"><FileText size={12} className="mr-1"/> Ghi chú</label><textarea value={note} onChange={(e) => setNote(e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-50 outline-none resize-none bg-white transition-all placeholder-gray-400" rows={3} placeholder="Ví dụ: Ít đá, không đường..."/></div>
        </div>
        <div className="p-3 border-t border-gray-100 bg-white"><button onClick={handleConfirm} disabled={isOutOfStock} className={`w-full font-bold py-3 rounded-xl shadow-md hover:shadow-lg active:scale-[0.98] transition-all flex justify-between px-5 items-center text-base ${isOutOfStock ? 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none' : 'bg-blue-600 text-white hover:bg-blue-700'}`}><span className="flex items-center"><PlusCircle size={20} className="mr-2"/> {isOutOfStock ? "Hết hàng" : "Thêm"}</span>{!isOutOfStock && <span className="bg-white/20 px-2 py-0.5 rounded text-sm font-semibold">{total.toLocaleString('vi-VN')} đ</span>}</button></div>
      </div>
    </div>
  );
};

const FoodCard = ({ item, categories, isEditing, isStockEditing, onUpdate, onDelete, onDragStart, onDragEnter, onDragEnd, onInitiateAddToCart }) => {
  const [isHovered, setIsHovered] = useState(false); const [isDragEnabled, setIsDragEnabled] = useState(false); const [showTagMenu, setShowTagMenu] = useState(false); const [selectedSizeIdx, setSelectedSizeIdx] = useState(0); const fileInputRef = useRef(null);
  useEffect(() => { if (item.sizes && item.sizes.length > 0 && selectedSizeIdx >= item.sizes.length) setSelectedSizeIdx(0); }, [item.sizes]);
  const isLowStock = item.quantity <= 5; const isOutOfStock = item.quantity <= 0;
  const quantityDisplay = isOutOfStock ? <span className="bg-gray-800 text-white px-3 py-1 rounded-md text-xs font-bold shadow-sm border border-gray-600">Hết hàng</span> : isLowStock ? <span className="bg-red-600 text-white border border-red-700 px-3 py-1 rounded-md text-xs font-bold shadow-sm">Còn: {item.quantity}</span> : <span className="bg-green-600 text-white border border-green-700 px-3 py-1 rounded-md text-xs font-bold shadow-sm">Sẵn sàng</span>;
  const handleImageUpload = (e) => { const file = e.target.files[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => onUpdate(item.id, 'image', reader.result); reader.readAsDataURL(file); } };
  const handleSizeChange = (index, field, value) => { const newSizes = [...item.sizes]; newSizes[index][field] = field === 'price' ? Number(value) : value; onUpdate(item.id, 'sizes', newSizes); };
  const handleAddCategory = (newCat) => { if (!newCat || newCat === "Tất cả") return; const currentCats = item.categories || []; if (!currentCats.includes(newCat)) onUpdate(item.id, 'categories', [...currentCats, newCat]); setShowTagMenu(false); };
  const handleRemoveCategory = (catToRemove) => { const currentCats = item.categories || []; const newCats = currentCats.filter(c => c !== catToRemove); if (newCats.length === 0) newCats.push("Khác"); onUpdate(item.id, 'categories', newCats); };
  const handleRemoveSize = (index) => { const newSizes = [...item.sizes]; newSizes.splice(index, 1); onUpdate(item.id, 'sizes', newSizes); };
  const canEditQuantity = isEditing || isStockEditing;
  const inputClass = "border border-gray-300 bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded px-2 py-1 outline-none transition-all w-full text-gray-900";
  const showDetails = isEditing || isStockEditing ? true : isHovered;

  return (
    <div className={`relative w-full group ${isEditing ? (isDragEnabled ? 'cursor-grab active:cursor-grabbing' : '') : ''}`} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)} draggable={isEditing && isDragEnabled} onDragStart={(e) => onDragStart(e, item.id)} onDragEnter={(e) => onDragEnter(e, item.id)} onDragEnd={onDragEnd} onDragOver={(e) => e.preventDefault()}>
      {isEditing && ( <div className="absolute top-3 right-3 z-50"> <div className="relative"> <button onClick={(e) => { e.stopPropagation(); setShowTagMenu(!showTagMenu); }} className="bg-white text-gray-800 p-2 rounded-full shadow-md border border-gray-300 hover:bg-blue-50 transition-all hover:border-blue-300 focus:outline-none"> <Tag size={20} /> {(item.categories?.length > 0) && ( <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full border-2 border-white shadow-sm">{item.categories.length}</span> )} </button> {showTagMenu && ( <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-300 p-2 z-50 max-h-64 overflow-y-auto custom-scrollbar" onClick={(e) => e.stopPropagation()} > <div className="space-y-1"> {categories.filter(c => c !== 'Tất cả').map(cat => { const isActive = (item.categories || []).includes(cat); return ( <button key={cat} onClick={() => { if(isActive) handleRemoveCategory(cat); else handleAddCategory(cat); }} className={`w-full text-left px-3 py-2 text-sm rounded-lg flex justify-between ${isActive ? "bg-blue-100 text-blue-800 font-bold border border-blue-200" : "hover:bg-gray-100 text-gray-800"}`}> <span>{cat}</span>{isActive && <Check size={16} className="text-blue-600" />} </button> ); })} </div> <div className="border-t border-gray-200 my-2"></div> <button onClick={() => handleAddCategory(prompt("Tên danh mục mới:"))} className="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50 text-emerald-700 font-bold rounded-lg flex items-center"><PlusCircle size={16} className="mr-2"/> Tạo mới</button> </div> )} </div> </div> )}
      <div className={`bg-white rounded-xl overflow-hidden transform-gpu transition-all duration-300 ease-out border ${isHovered ? 'shadow-xl -translate-y-1 border-gray-200' : 'shadow-sm border-gray-100'} ${isEditing ? 'border-dashed border-2 border-gray-400' : ''} ${isStockEditing && !isEditing ? 'border-blue-400 ring-2 ring-blue-100' : ''}`}>
        <div className="relative h-56 w-full overflow-hidden bg-gray-100">
          <img src={item.image} alt={item.name} className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${isOutOfStock && !isEditing ? 'grayscale opacity-60' : ''}`} onError={(e) => { e.target.src = "https://via.placeholder.com/400x300?text=No+Image"; }} />
          {isEditing && ( <div className="absolute top-3 left-3 z-30 bg-white/90 backdrop-blur p-2 rounded-lg shadow-lg cursor-grab hover:bg-white text-gray-700 border border-gray-300 transition-colors" onMouseEnter={() => setIsDragEnabled(true)} onMouseLeave={() => setIsDragEnabled(false)}> <GripVertical size={20} /> </div> )}
          {isEditing && ( <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity z-20 backdrop-blur-[2px]" onClick={(e) => { e.stopPropagation(); fileInputRef.current.click(); }}> <Upload size={32} className="text-white mb-2" /><span className="text-white text-sm font-bold px-3 py-1 bg-black/60 rounded-full border border-white/30">Đổi ảnh</span><input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} /> </div> )}
          {!canEditQuantity && quantityDisplay && ( <div className="absolute top-3 right-3 z-10"> {quantityDisplay} </div> )}
        </div>
        <div className="p-5">
          <div className="mb-2">
            {isEditing ? ( <input className={`${inputClass} font-bold text-lg text-gray-900`} value={item.name} onChange={(e) => onUpdate(item.id, 'name', e.target.value)} placeholder="Tên món ăn..." /> ) : ( <h3 className="text-xl font-bold text-gray-900 leading-tight">{item.name}</h3> )}
          </div>
          {canEditQuantity && ( <div className={`mb-4 flex items-center justify-between p-3 rounded-lg ${isStockEditing && !isEditing ? 'bg-blue-50 border border-blue-200' : 'bg-gray-100 border border-gray-200'}`}> <label className="text-sm font-bold text-gray-700 flex items-center"><Package size={16} className="mr-2 text-gray-500"/> Tồn kho:</label> <input type="number" className={`w-20 font-bold text-center outline-none rounded py-1 ${isStockEditing && !isEditing ? 'text-blue-800 bg-white border border-blue-300' : 'bg-white border border-gray-300 text-gray-900'}`} value={item.quantity} onChange={(e) => onUpdate(item.id, 'quantity', Number(e.target.value))} /> </div> )}
          <div className={`transition-all duration-500 ease-in-out overflow-hidden ${showDetails ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="mb-4 mt-2"> {isEditing ? ( <textarea className={`${inputClass} text-sm h-20 resize-none text-gray-800`} value={item.description} onChange={(e) => onUpdate(item.id, 'description', e.target.value)} placeholder="Mô tả chi tiết món ăn..." /> ) : ( <p className="text-sm text-gray-600 leading-relaxed font-medium">{item.description}</p> )} </div>
            <div className="border-t border-gray-200 pt-4 space-y-2">
              {(item.sizes || []).map((size, idx) => (
                <div key={idx} className={`flex justify-between items-center text-sm p-2 rounded-lg cursor-pointer transition-all ${!isEditing && !canEditQuantity && selectedSizeIdx === idx ? 'bg-orange-50 border border-orange-300 ring-1 ring-orange-200' : 'hover:bg-gray-100 border border-transparent'}`} onClick={() => !isEditing && !canEditQuantity && setSelectedSizeIdx(idx)}>
                  {isEditing ? ( <> <input className={`${inputClass} w-1/3 mr-2`} value={size.name} onChange={(e) => handleSizeChange(idx, 'name', e.target.value)} placeholder="Size" /> <div className="flex items-center w-2/3 gap-2"> <input type="number" className={`${inputClass} text-right`} value={size.price} onChange={(e) => handleSizeChange(idx, 'price', e.target.value)} placeholder="Giá" /><span className="ml-2 text-gray-600 font-bold">đ</span> <button onClick={() => handleRemoveSize(idx)} className="text-red-500 hover:text-red-700 p-1 bg-red-50 rounded"><X size={16}/></button> </div> </> ) : ( <> <div className="flex items-center"> {!isEditing && !canEditQuantity && ( <div className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center transition-all ${selectedSizeIdx === idx ? 'border-orange-500 bg-white' : 'border-gray-400'}`}> {selectedSizeIdx === idx && <div className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-in zoom-in"></div>} </div> )} <span className="font-bold text-gray-700 text-base">{size.name}</span> </div> <span className="font-extrabold text-gray-900 text-lg">{(size.price || 0).toLocaleString('vi-VN')} đ</span> </> )}
                </div>
              ))}
              {isEditing && ( <button className="w-full mt-3 py-2 border-2 border-dashed border-blue-300 text-blue-600 text-sm font-bold rounded-lg hover:bg-blue-50 transition-colors flex items-center justify-center" onClick={() => onUpdate(item.id, 'sizes', [...item.sizes, { name: "Mới", price: 0 }])}> <Plus size={16} className="mr-1"/> Thêm size </button> )}
            </div>
            {isEditing ? ( <button onClick={() => onDelete(item.id)} className="mt-6 w-full bg-white text-red-600 text-sm font-bold py-2.5 rounded-lg border-2 border-red-100 hover:bg-red-50 hover:border-red-200 flex items-center justify-center transition-all"> <Trash2 size={16} className="mr-2" /> Xóa món này </button> ) : !canEditQuantity && ( <button onClick={() => { const sizeToadd = item.sizes?.[selectedSizeIdx]; if (sizeToadd) onInitiateAddToCart(item, sizeToadd); else alert("Vui lòng chọn size!"); }} disabled={isOutOfStock} className={`mt-6 w-full text-base font-bold py-3.5 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center ${isOutOfStock ? 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none' : 'bg-blue-700 text-white hover:bg-blue-800 hover:shadow-blue-200 active:scale-[0.98]'}`} > {isOutOfStock ? "Tạm hết hàng" : <><Plus size={20} className="mr-2" /> Thêm vào đơn</>} </button> )}
          </div>
        </div>
      </div>
    </div>
  );
};

const CartModal = ({ cart, orderOptions, onUpdateQuantity, onRemove, onCheckout, onClose, items }) => {
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const [selectedTagId, setSelectedTagId] = useState('');
  const [customerInfo, setCustomerInfo] = useState({});
  const selectedOption = orderOptions.find(opt => opt.id === selectedTagId);
  const isRequiredFilled = selectedOption?.requiredFields?.every(field => customerInfo[field] && customerInfo[field].trim() !== '') ?? true;
  const handleInfoChange = (field, value) => { setCustomerInfo(prev => ({ ...prev, [field]: value })); };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white h-full shadow-2xl p-6 flex flex-col">
        <div className="flex justify-between items-center mb-5 border-b border-gray-200 pb-5">
          <h2 className="text-2xl font-extrabold text-gray-900 flex items-center"><ShoppingBag size={28} className="mr-2.5 text-blue-700"/> Giỏ hàng ({cart.length})</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 hover:text-gray-900 transition-colors"><X size={24}/></button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
          {cart.length === 0 ? ( <div className="flex flex-col items-center justify-center h-64 text-gray-400"> <Package size={64} className="mb-4 opacity-20"/> <p className="text-lg font-medium text-gray-500">Giỏ hàng đang trống</p> <button onClick={onClose} className="mt-4 text-blue-600 font-bold hover:underline">Quay lại thực đơn</button> </div> ) : (
            cart.map((cartItem, idx) => {
              const originalItem = items.find(i => i.id === cartItem.id);
              const maxStock = originalItem ? originalItem.quantity : 0;
              const isMax = cartItem.quantity >= maxStock;

              return (
                <div key={idx} className="flex justify-between items-start bg-gray-50 p-4 rounded-xl border border-gray-200 hover:border-blue-300 transition-colors group shadow-sm">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 text-lg leading-tight mb-1">{cartItem.name}</h4>
                    <div className="flex items-center justify-between mt-2.5">
                      <span className="bg-white px-2.5 py-1 rounded-md border border-gray-300 text-xs font-bold text-gray-600 shadow-sm">Size {cartItem.sizeName}</span>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => onUpdateQuantity(idx, -1)} className="w-9 h-9 flex items-center justify-center bg-gray-900 text-white rounded-lg shadow-md hover:bg-black active:scale-95 transition-all"> <Minus size={18} strokeWidth={3} color="white"/> </button>
                        <span className="w-9 text-center font-extrabold text-gray-900 text-xl">{cartItem.quantity}</span>
                        <button onClick={() => onUpdateQuantity(idx, 1)} className={`w-9 h-9 flex items-center justify-center rounded-lg shadow-md transition-all active:scale-95 ${isMax ? 'bg-gray-300 cursor-not-allowed' : 'bg-gray-900 text-white hover:bg-black'}`} disabled={isMax}> <Plus size={18} strokeWidth={3} color="white"/> </button>
                      </div>
                    </div>
                    {cartItem.note && ( <div className="mt-3 text-xs text-gray-700 bg-white p-2.5 rounded-lg border border-gray-200 flex items-start shadow-sm font-medium"> <FileText size={14} className="mr-2 mt-0.5 shrink-0 text-blue-500"/> <span className="italic">"{cartItem.note}"</span> </div> )}
                  </div>
                  <div className="text-right flex flex-col items-end justify-between h-full ml-4">
                    <p className="font-extrabold text-blue-700 text-lg mb-3">{(cartItem.price * cartItem.quantity).toLocaleString('vi-VN')} đ</p>
                    <button onClick={() => onRemove(idx)} className="text-xs font-bold text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-md transition-colors flex items-center opacity-70 group-hover:opacity-100 border border-transparent hover:border-red-100"> <Trash2 size={14} className="mr-1"/> Xóa </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {cart.length > 0 && (
          <div className="py-5 border-t border-gray-200">
            <label className="block text-sm font-bold text-gray-800 mb-3 flex items-center"><MapPin size={18} className="mr-2 text-orange-600"/> Chọn Bàn / Hình thức (Bắt buộc)</label>
            <div className="flex flex-wrap gap-2 mb-4">
              {orderOptions.map(opt => ( <button key={opt.id} onClick={() => { setSelectedTagId(opt.id); setCustomerInfo({}); }} className={`px-4 py-2 rounded-lg text-sm font-bold border-2 transition-all shadow-sm focus:outline-none ${selectedTagId === opt.id ? 'bg-orange-600 text-white border-orange-600 shadow-orange-200 transform scale-105' : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400 hover:text-gray-800'}`}> {opt.label} </button> ))}
            </div>
            {selectedOption && selectedOption.requiredFields?.length > 0 && ( 
              <div className="bg-orange-50 p-4 rounded-xl border border-orange-200 space-y-3 animate-in fade-in"> 
                <p className="text-xs font-bold text-orange-800 uppercase tracking-wide">Thông tin bắt buộc:</p> 
                {selectedOption.requiredFields.map(field => ( 
                  <div key={field}> 
                    <input 
                      type="text" 
                      placeholder={`Nhập ${field}...`} 
                      className="w-full text-sm p-2 bg-transparent border-b-2 border-orange-200 focus:border-orange-500 outline-none text-gray-800 font-medium placeholder-gray-400" 
                      onChange={(e) => handleInfoChange(field, e.target.value)} 
                    /> 
                  </div> 
                ))} 
              </div> 
            )}
          </div>
        )}
        <div className="border-t border-gray-200 pt-5 mt-2">
          <div className="flex justify-between items-center mb-6"> <span className="text-gray-600 font-bold">Tổng cộng</span> <span className="text-3xl font-extrabold text-blue-800">{total.toLocaleString('vi-VN')} đ</span> </div>
          <button onClick={() => onCheckout(selectedOption?.label, customerInfo)} disabled={cart.length === 0 || !selectedTagId || !isRequiredFilled} className={`w-full py-4 rounded-xl font-bold text-white text-lg shadow-lg transition-all flex items-center justify-center ${cart.length === 0 || !selectedTagId || !isRequiredFilled ? 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none' : 'bg-blue-700 hover:bg-blue-800 hover:shadow-blue-200 active:scale-[0.98]'}`}> <CheckCircle size={24} className="mr-2"/> Xác nhận đặt món </button>
        </div>
      </div>
    </div>
  );
};

const TagSettingsModal = ({ options, onSave, onClose }) => {
  const [localOptions, setLocalOptions] = useState(options);
  const dragItem = useRef(); const dragOverItem = useRef();
  const handleAdd = () => { const label = prompt("Tên Tag mới (VD: Bàn 6, GrabFood):"); if (label) setLocalOptions([...localOptions, { id: Date.now().toString(), label, requiredFields: [] }]); };
  const handleDelete = (id) => { if (confirm("Xóa Tag này?")) setLocalOptions(localOptions.filter(o => o.id !== id)); };
  const handleEditFields = (id) => { const opt = localOptions.find(o => o.id === id); const current = opt.requiredFields.join(", "); const input = prompt("Nhập các trường bắt buộc (cách nhau bởi dấu phẩy):", current); if (input !== null) { const fields = input.split(',').map(s => s.trim()).filter(s => s); setLocalOptions(localOptions.map(o => o.id === id ? { ...o, requiredFields: fields } : o)); } };
  const handleDragStart = (e, position) => { dragItem.current = position; };
  const handleDragEnter = (e, position) => { dragOverItem.current = position; };
  const handleDragEnd = () => { const copy = [...localOptions]; const item = copy[dragItem.current]; copy.splice(dragItem.current, 1); copy.splice(dragOverItem.current, 0, item); dragItem.current = null; dragOverItem.current = null; setLocalOptions(copy); };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl p-6 max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4"> <h2 className="text-xl font-bold flex items-center text-gray-800"><Settings className="mr-2"/> Cấu hình Tag Đặt hàng</h2> <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full"><X/></button> </div>
        <div className="flex-1 overflow-y-auto space-y-2 mb-4 custom-scrollbar">
          {localOptions.map((opt, idx) => (
            <div key={opt.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-200 shadow-sm" draggable onDragStart={(e) => handleDragStart(e, idx)} onDragEnter={(e) => handleDragEnter(e, idx)} onDragEnd={handleDragEnd}>
              <div className="flex items-center gap-3"> <Move size={16} className="text-gray-400 cursor-move"/> <div> <div className="font-bold text-gray-800">{opt.label}</div> <div className="text-xs text-gray-500 font-medium"> Bắt buộc: {opt.requiredFields.length > 0 ? <span className="text-red-500">{opt.requiredFields.join(', ')}</span> : 'Không'} </div> </div> </div>
              <div className="flex gap-2"> <button onClick={() => handleEditFields(opt.id)} className="p-2 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 text-blue-600 shadow-sm" title="Sửa trường bắt buộc"><Pen size={14}/></button> <button onClick={() => handleDelete(opt.id)} className="p-2 bg-white border border-red-200 rounded-lg hover:bg-red-50 text-red-600 shadow-sm" title="Xóa"><Trash2 size={14}/></button> </div>
            </div>
          ))}
          <button onClick={handleAdd} className="w-full py-3 border-2 border-dashed border-gray-300 text-gray-500 rounded-xl font-bold hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50 flex items-center justify-center transition-all"> <Plus size={16} className="mr-2"/> Thêm Tag mới </button>
        </div>
        <button onClick={() => onSave(localOptions)} className="w-full bg-blue-700 text-white py-3.5 rounded-xl font-bold hover:bg-blue-800 shadow-lg active:scale-[0.98] transition-all">Lưu thay đổi</button>
      </div>
    </div>
  );
};

// --- COMPONENT GOM NHÓM ĐƠN HÀNG (POPUP) ---
const GroupAssignModal = ({ existingGroups, onAssign, onClose }) => {
  const [newGroupName, setNewGroupName] = useState('');
   
  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-sm rounded-xl shadow-2xl p-5 flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg flex items-center text-gray-800"><Users size={20} className="mr-2 text-indigo-600"/> Gom nhóm đơn hàng</h3>
          <button onClick={onClose}><X size={20} className="text-gray-400 hover:text-gray-600"/></button>
        </div>
        
        <div className="space-y-3 mb-4">
          <div className="text-xs font-bold text-gray-500 uppercase">Tạo nhóm mới</div>
          <div className="flex gap-2 border-b border-gray-300 pb-1">
             {/* INPUT TRONG SUỐT CHO TÊN NHÓM */}
            <input 
              value={newGroupName}
              onChange={e => setNewGroupName(e.target.value)}
              className="flex-1 px-2 py-1 text-sm outline-none bg-transparent placeholder-gray-400 font-medium"
              placeholder="VD: Tiệc Cty A..."
            />
            <button 
              onClick={() => onAssign(newGroupName)} 
              disabled={!newGroupName.trim()}
              className="bg-indigo-600 text-white p-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus size={16}/>
            </button>
          </div>

          <div className="text-xs font-bold text-gray-500 uppercase mt-4">Hành động khác</div>
          <button 
            onClick={() => onAssign(null)} 
            className="w-full bg-red-50 text-red-600 border border-red-100 px-3 py-2 rounded-lg text-sm font-bold hover:bg-red-100 flex items-center justify-center"
          >
            <MinusCircle size={16} className="mr-2"/> Gỡ nhóm (Ungroup)
          </button>

          {existingGroups.length > 0 && (
            <>
              <div className="text-xs font-bold text-gray-500 uppercase mt-4">Chọn nhóm có sẵn</div>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto custom-scrollbar">
                {existingGroups.map(g => (
                  <button 
                    key={g} 
                    onClick={() => onAssign(g)}
                    className="bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-indigo-100 border border-indigo-100"
                  >
                    {g}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// --- COMPONENT DANH SÁCH ĐƠN MỚI ---
const NewOrderList = ({ orders, orderOptions = [], onConfirmOrder, onDeleteOrder, onUpdateOrderNote, onAssignGroup }) => {
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [filterTag, setFilterTag] = useState([]); // Array for multi-select
  const [filterGroup, setFilterGroup] = useState(null); // Filter by Group Name
  const [showGroupModal, setShowGroupModal] = useState(false);

  // Active groups (Sử dụng useMemo để tránh tính toán lại không cần thiết)
  const activeGroups = useMemo(() => [...new Set(orders.map(o => o.groupName).filter(Boolean))], [orders]);

  // FIX: Reset group filter if group no longer exists
  useEffect(() => {
    if (filterGroup && !activeGroups.includes(filterGroup)) {
      setFilterGroup(null);
    }
  }, [activeGroups, filterGroup]);

  // Lọc đơn
  const filteredOrders = orders.filter(o => {
    const matchTag = filterTag.length === 0 || filterTag.includes(o.orderType);
    const matchGroup = !filterGroup || o.groupName === filterGroup;
    return matchTag && matchGroup;
  });

  const toggleSelect = (id) => { const newSet = new Set(selectedIds); if (newSet.has(id)) newSet.delete(id); else newSet.add(id); setSelectedIds(newSet); };
  const handleSelectAll = () => { if (selectedIds.size === filteredOrders.length) setSelectedIds(new Set()); else setSelectedIds(new Set(filteredOrders.map(o => o.id))); };
   
  const handleConfirmSelected = () => { 
    const ordersToConfirm = Array.from(selectedIds);
    if(confirm(`Xác nhận ${ordersToConfirm.length} đơn hàng?`)) {
       ordersToConfirm.forEach(id => onConfirmOrder(id)); 
       setSelectedIds(new Set());
    }
  };
   
  const handleDeleteSelected = () => { 
    const ordersToDelete = orders.filter(o => selectedIds.has(o.id)); 
    const allItems = ordersToDelete.flatMap(o => o.items);
    onDeleteOrder(Array.from(selectedIds), allItems); 
    setSelectedIds(new Set()); 
  };

  const handleGroupAssign = (groupName) => {
    onAssignGroup(Array.from(selectedIds), groupName);
    setShowGroupModal(false);
    setSelectedIds(new Set());
  };

  const toggleFilterTag = (tag) => {
    if (filterTag.includes(tag)) setFilterTag(filterTag.filter(t => t !== tag));
    else setFilterTag([...filterTag, tag]);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 min-h-[500px]">
      <h2 className="text-2xl font-bold mb-6 flex items-center text-blue-800"><Receipt size={24} className="mr-2"/> Đơn hàng mới ({orders.length})</h2>
      
      {showGroupModal && <GroupAssignModal existingGroups={activeGroups} onAssign={handleGroupAssign} onClose={() => setShowGroupModal(false)} />}

      {/* FILTER BAR */}
      <div className="flex flex-col gap-2 mb-4">
        {/* Tag Filter */}
        <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-1">
            <button onClick={() => setFilterTag([])} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all border focus:outline-none ${filterTag.length === 0 ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>Tất cả</button>
            {orderOptions.map(opt => (
            <button key={opt.id} onClick={() => toggleFilterTag(opt.label)} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all border focus:outline-none ${filterTag.includes(opt.label) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>{opt.label}</button>
            ))}
        </div>
        {/* Group Filter */}
        {activeGroups.length > 0 && (
          <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-1 border-t border-dashed border-gray-200 pt-2">
            <span className="text-xs font-bold text-gray-400 flex items-center mr-1"><Users size={12} className="mr-1"/> Nhóm:</span>
            <button onClick={() => setFilterGroup(null)} className={`px-2 py-1 rounded text-xs font-bold focus:outline-none ${!filterGroup ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:bg-gray-100'}`}>Tất cả</button>
            {activeGroups.map(g => (
                <button key={g} onClick={() => setFilterGroup(g)} className={`px-2 py-1 rounded text-xs font-bold focus:outline-none ${filterGroup === g ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>{g}</button>
            ))}
          </div>
        )}
      </div>
      
      {/* BULK ACTIONS */}
      <div className="flex gap-2 mb-4 justify-between items-center bg-gray-50 p-2 rounded-xl">
         <button onClick={handleSelectAll} className="px-3 py-2 text-sm text-gray-600 hover:bg-gray-200 rounded-lg flex items-center focus:outline-none transition-colors"> {selectedIds.size === filteredOrders.length && filteredOrders.length > 0 ? <CheckSquare size={18} className="mr-2 text-blue-600"/> : <Square size={18} className="mr-2 text-gray-400"/>} Chọn tất cả </button>
         {selectedIds.size > 0 && (
           <div className="flex gap-2">
             <button onClick={() => setShowGroupModal(true)} className="px-3 py-2 text-sm bg-indigo-600 text-white font-bold hover:bg-indigo-700 rounded-lg shadow-sm flex items-center transition-all"> <Users size={16} className="mr-1"/> Gom nhóm </button>
             <button onClick={handleDeleteSelected} className="px-3 py-2 text-sm bg-red-600 text-white font-bold hover:bg-red-700 rounded-lg shadow-sm flex items-center transition-all"> <Trash2 size={16} className="mr-1"/> Xóa ({selectedIds.size}) </button>
             <button onClick={handleConfirmSelected} className="px-3 py-2 text-sm bg-blue-600 text-white font-bold hover:bg-blue-700 rounded-lg shadow-sm flex items-center transition-all"> <Check size={16} className="mr-1"/> Xác nhận ({selectedIds.size}) </button>
           </div>
         )}
      </div>

      <div className="space-y-4">
        {filteredOrders.length === 0 ? <div className="text-gray-400 text-center py-20">Không có đơn hàng nào.</div> : filteredOrders.map(order => (
          <div key={order.id} className="border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow bg-yellow-50/60 animate-in slide-in-from-bottom-2 relative">
             <div className="absolute top-5 right-5">
               <button onClick={() => toggleSelect(order.id)} className={`text-gray-400 hover:text-blue-600 transition-colors bg-transparent border-none focus:outline-none ${selectedIds.has(order.id) ? 'text-blue-600' : ''}`}> {selectedIds.has(order.id) ? <CheckSquare size={24}/> : <Square size={24}/>} </button>
             </div>

            <div className="flex justify-between items-start mb-4 border-b border-yellow-100 pb-3 pr-10">
              <div>
                <div className="flex items-center text-sm text-gray-600 font-bold"><Clock size={16} className="mr-1.5"/> {safeDate(order.createdAt)}</div>
                <div className="flex gap-2 mt-1.5 flex-wrap">
                    {order.orderType && <span className="bg-purple-100 text-purple-800 text-xs px-2.5 py-1 rounded border border-purple-200 font-bold inline-block shadow-sm">{order.orderType}</span>}
                    {order.groupName && <span className="bg-indigo-100 text-indigo-800 text-xs px-2.5 py-1 rounded border border-indigo-200 font-bold flex items-center shadow-sm"><Users size={10} className="mr-1"/> {order.groupName}</span>}
                </div>
                {order.customerInfo && Object.entries(order.customerInfo).length > 0 && (
                  <div className="mt-2 text-xs text-gray-700 bg-white p-2 rounded-lg border border-gray-200 shadow-sm">
                    {Object.entries(order.customerInfo).map(([k, v]) => <div key={k}><span className="font-bold text-gray-900">{k}:</span> {v}</div>)}
                  </div>
                )}
              </div>
              <span className="bg-yellow-400 text-yellow-900 text-xs px-3 py-1 rounded-full font-extrabold shadow-sm animate-pulse">Mới</span>
            </div>
             
            <InternalNote note={order.notes_new} onSave={(val) => onUpdateOrderNote(order.id, 'notes_new', val)} placeholder="Thêm ghi chú cho Bếp/Kho..."/>

            <div className="space-y-3 mb-4 mt-3">{order.items.map((item, idx) => (
              <div key={idx} className="text-sm flex justify-between border-b border-gray-100 pb-2 last:border-0">
                  <span className="text-gray-800"><span className="font-extrabold text-base">{item.quantity}x</span> {item.name} <span className="text-gray-500">({item.sizeName})</span></span>
                  <span className="font-bold text-gray-900">{(item.price*item.quantity).toLocaleString('vi-VN')}đ</span>
              </div>
            ))}</div>
            <div className="flex justify-between items-center pt-3 border-t border-yellow-200">
              <span className="text-xl font-extrabold text-blue-800">{order.total.toLocaleString('vi-VN')} đ</span>
              <div className="flex gap-2">
                <button onClick={() => onDeleteOrder([order.id], order.items)} className="bg-white border-2 border-red-100 text-red-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-red-50 shadow-sm hover:border-red-200 transition-all">Xóa</button>
                <button onClick={() => onConfirmOrder(order.id)} className="bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-blue-800 shadow-md shadow-blue-200 transition-all active:scale-95">Xác nhận</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- COMPONENT QUẢN LÝ THANH TOÁN (STYLE BỘ LỌC TRONG SUỐT) ---
const PaymentList = ({ orders, orderOptions = [], onUpdatePaymentStatus, onDeleteOrder, onUpdateOrderNote, onAssignGroup }) => {
    const [filter, setFilter] = useState('all');
    const [filterTag, setFilterTag] = useState([]); 
    const [filterGroup, setFilterGroup] = useState(null);
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [showGroupModal, setShowGroupModal] = useState(false);

    const activeGroups = useMemo(() => [...new Set(orders.map(o => o.groupName).filter(Boolean))], [orders]);
     
    // FIX: Reset group filter if group no longer exists
    useEffect(() => {
        if (filterGroup && !activeGroups.includes(filterGroup)) {
        setFilterGroup(null);
        }
    }, [activeGroups, filterGroup]);

    const filteredOrders = orders.filter(o => { 
        const matchStatus = (filter === 'all') || (filter === 'paid' ? o.paymentStatus === 'paid' : o.paymentStatus !== 'paid');
        const matchTag = (filterTag.length === 0 || filterTag.includes(o.orderType));
        const matchGroup = !filterGroup || o.groupName === filterGroup;
        return matchStatus && matchTag && matchGroup;
    });

    const totalRevenue = orders.filter(o => o.paymentStatus === 'paid').reduce((sum, o) => sum + (o.total || 0), 0);
    const toggleSelect = (id) => { const newSet = new Set(selectedIds); if (newSet.has(id)) newSet.delete(id); else newSet.add(id); setSelectedIds(newSet); };
    const handleSelectAll = () => { if (selectedIds.size === filteredOrders.length) setSelectedIds(new Set()); else setSelectedIds(new Set(filteredOrders.map(o => o.id))); };
    const handleDeleteSelected = () => { const ordersToDelete = orders.filter(o => selectedIds.has(o.id)); const allItems = ordersToDelete.flatMap(o => o.items); onDeleteOrder(Array.from(selectedIds), allItems); setSelectedIds(new Set()); };
     
    const handleBulkPaymentStatus = (newStatus) => {
        const ids = Array.from(selectedIds);
        ids.forEach(id => onUpdatePaymentStatus(id, newStatus));
        setSelectedIds(new Set());
    };

    const handleGroupAssign = (groupName) => {
        onAssignGroup(Array.from(selectedIds), groupName);
        setShowGroupModal(false);
        setSelectedIds(new Set());
    };

    const toggleFilterTag = (tag) => {
        if (filterTag.includes(tag)) setFilterTag(filterTag.filter(t => t !== tag));
        else setFilterTag([...filterTag, tag]);
    };

    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 min-h-[500px]">
         <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
            <h2 className="text-2xl font-bold flex items-center text-emerald-800"><DollarSign size={28} className="mr-2"/> Quản lý Thanh toán</h2>
            <div className="bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-200 shadow-sm"> <span className="text-sm text-emerald-700 font-bold block">Tổng doanh thu</span> <span className="text-2xl font-extrabold text-emerald-900">{totalRevenue.toLocaleString('vi-VN')} đ</span> </div>
        </div>

        {showGroupModal && <GroupAssignModal existingGroups={activeGroups} onAssign={handleGroupAssign} onClose={() => setShowGroupModal(false)} />}
        
        {/* FILTER BAR */}
        <div className="flex flex-col gap-2 mb-4">
            <div className="flex space-x-2"> 
                {['all', 'unpaid', 'paid'].map(f => ( <button key={f} onClick={() => { setFilter(f); setSelectedIds(new Set()); }} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all border focus:outline-none ${filter === f ? 'bg-gray-900 text-white border-gray-900 shadow-md' : 'bg-transparent text-gray-500 border-transparent hover:border-gray-200 hover:text-gray-800'}`}> {f === 'all' ? 'Tất cả' : f === 'unpaid' ? 'Chưa thanh toán' : 'Đã thanh toán'} </button> ))} 
            </div>
             
            <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-1">
                <button onClick={() => setFilterTag([])} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all border focus:outline-none ${filterTag.length === 0 ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>Tất cả (Tag)</button>
                {orderOptions.map(opt => ( <button key={opt.id} onClick={() => toggleFilterTag(opt.label)} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all border focus:outline-none ${filterTag.includes(opt.label) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>{opt.label}</button> ))}
            </div>

            {activeGroups.length > 0 && (
                <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-1 border-t border-dashed border-gray-200 pt-2">
                    <span className="text-xs font-bold text-gray-400 flex items-center mr-1"><Users size={12} className="mr-1"/> Nhóm:</span>
                    <button onClick={() => setFilterGroup(null)} className={`px-2 py-1 rounded text-xs font-bold focus:outline-none ${!filterGroup ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:bg-gray-100'}`}>Tất cả</button>
                    {activeGroups.map(g => (
                        <button key={g} onClick={() => setFilterGroup(g)} className={`px-2 py-1 rounded text-xs font-bold focus:outline-none ${filterGroup === g ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>{g}</button>
                    ))}
                </div>
            )}
        </div>
        
        <div className="flex gap-2 mb-4 justify-between items-center bg-gray-50 p-2 rounded-xl">
             <button onClick={handleSelectAll} className="px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-200 rounded-lg border border-gray-300 flex items-center bg-transparent focus:outline-none transition-colors"> {selectedIds.size === filteredOrders.length && filteredOrders.length > 0 ? <CheckSquare size={18} className="mr-2 text-blue-600"/> : <Square size={18} className="mr-2 text-gray-400"/>} Chọn tất cả </button>
             {selectedIds.size > 0 && (
                <div className="flex gap-2 flex-wrap justify-end">
                 <button onClick={() => setShowGroupModal(true)} className="px-3 py-2 text-sm bg-indigo-600 text-white font-bold hover:bg-indigo-700 rounded-lg shadow-sm flex items-center transition-all"> <Users size={16} className="mr-1"/> Gom nhóm </button>
                 <button onClick={() => handleBulkPaymentStatus('paid')} className="px-3 py-2 text-sm bg-emerald-600 text-white font-bold hover:bg-emerald-700 rounded-lg shadow-sm transition-all">Đã TT</button>
                 <button onClick={() => handleBulkPaymentStatus('unpaid')} className="px-3 py-2 text-sm bg-orange-500 text-white font-bold hover:bg-orange-600 rounded-lg shadow-sm transition-all">Chưa TT</button>
                 <button onClick={handleDeleteSelected} className="px-3 py-2 text-sm bg-red-600 text-white font-bold hover:bg-red-700 rounded-lg shadow-sm flex items-center transition-all"> <Trash2 size={18} className="mr-2"/> Xóa </button>
                </div>
             )}
        </div>
        
        <div className="space-y-4">
            {filteredOrders.length === 0 ? <div className="text-gray-400 text-center py-20">Không tìm thấy đơn hàng nào.</div> : filteredOrders.map(order => (
                <div key={order.id} className={`border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow relative ${order.paymentStatus==='paid' ? 'bg-emerald-50/50' : 'bg-red-50/50'}`}>
                    <div className="absolute top-5 right-5">
                      <button onClick={() => toggleSelect(order.id)} className={`text-gray-400 hover:text-blue-600 transition-colors bg-transparent border-none focus:outline-none ${selectedIds.has(order.id) ? 'text-blue-600' : ''}`}> {selectedIds.has(order.id) ? <CheckSquare size={24}/> : <Square size={24}/>} </button>
                    </div>
                    <div className="flex justify-between items-start mb-3 border-b border-gray-200 pb-3 pr-10">
                        <div>
                            <div className="flex items-center text-sm text-gray-600 font-bold"> <Clock size={16} className="mr-1.5"/> {safeDate(order.createdAt)} </div>
                            <div className="flex gap-2 mt-1.5 flex-wrap">
                                <span className="bg-gray-100 text-gray-800 text-xs px-2.5 py-1 rounded border border-gray-300 font-bold inline-block shadow-sm">{order.orderType}</span>
                                {order.groupName && <span className="bg-indigo-100 text-indigo-800 text-xs px-2.5 py-1 rounded border border-indigo-200 font-bold flex items-center shadow-sm"><Users size={10} className="mr-1"/> {order.groupName}</span>}
                            </div>
                            {order.customerInfo && Object.entries(order.customerInfo).length > 0 && (
                                <div className="mt-2 text-xs text-gray-700 font-medium"> {Object.entries(order.customerInfo).map(([k, v]) => <span key={k} className="mr-3 inline-block border-b border-gray-300 pb-0.5"><b>{k}:</b> {v}</span>)} </div>
                            )}
                        </div>
                        {order.paymentStatus==='paid' ? <span className="bg-emerald-100 text-emerald-800 text-xs px-3 py-1 rounded-full font-bold border border-emerald-200">Đã thanh toán</span> : <span className="bg-red-100 text-red-800 text-xs px-3 py-1 rounded-full font-bold border border-red-200">Chưa thanh toán</span>}
                    </div>
                    <InternalNote note={order.notes_payment} onSave={(val) => onUpdateOrderNote(order.id, 'notes_payment', val)} placeholder="Ghi chú thu ngân..."/>
                    <div className="space-y-2 mb-4 mt-3"> {order.items.map((item, idx) => ( <div key={idx} className="flex justify-between text-sm text-gray-800 border-b border-gray-100 pb-1 last:border-0"> <span><span className="font-extrabold">{item.quantity}x</span> {item.name} ({item.sizeName})</span> <span className="font-bold">{(item.price * item.quantity).toLocaleString('vi-VN')} đ</span> </div> ))} </div>
                    <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                        <span className="text-xl font-extrabold text-gray-900">{order.total.toLocaleString('vi-VN')} đ</span>
                        <div className="flex gap-2">
                             <button onClick={() => onDeleteOrder([order.id], order.items)} className="text-gray-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition-colors"><Trash2 size={20}/></button>
                             <button onClick={() => onUpdatePaymentStatus(order.id, order.paymentStatus==='paid' ? 'unpaid' : 'paid')} className={`px-5 py-2.5 rounded-lg text-sm font-bold shadow-sm transition-all active:scale-95 ${order.paymentStatus==='paid' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-red-600 text-white hover:bg-red-700'}`}> {order.paymentStatus==='paid' ? "Đã thanh toán" : "Chưa thanh toán"} </button>
                        </div>
                    </div>
                </div>
            ))}
        </div>
      </div>
  );
};

// ... (MAIN APP) ...
export default function App() {
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activeCategory, setActiveCategory] = useState("Tất cả");
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [firebaseError, setFirebaseError] = useState(null);
  const [flyingAnimations, setFlyingAnimations] = useState([]); 
  const [cart, setCart] = useState(() => { const s = localStorage.getItem('user_cart'); return s ? JSON.parse(s) : []; });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [pendingItem, setPendingItem] = useState(null);
  useEffect(() => { localStorage.setItem('user_cart', JSON.stringify(cart)); }, [cart]);
  const [isEditing, setIsEditing] = useState(false); 
  const [isStockEditing, setIsStockEditing] = useState(false); 
  const [stockTab, setStockTab] = useState('inventory'); 
  const [menuTitle, setMenuTitle] = useState("Thực Đơn");
  const [menuSubtitle, setMenuSubtitle] = useState("Tươi ngon • Đơn giản • Tinh tế");
  const [adminCode, setAdminCode] = useState('150106');
  const [stockCode, setStockCode] = useState('1501');
  const [categoryOrder, setCategoryOrder] = useState([]);
  const [orderOptions, setOrderOptions] = useState([]);
  const [showTagSettings, setShowTagSettings] = useState(false);
  
  // STATE MỚI CHO MODAL XÓA ĐƠN
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, orderIds: [], items: [] });
  
  const isOnline = !!db && !!auth;
  const dragItem = useRef(); const dragOverItem = useRef(); const dragCat = useRef(); const dragOverCat = useRef(); const cartButtonRef = useRef(null); 
   
  // ... (Load/Save/Auth/Sync Logic) ...
  const loadLocalData = () => { const savedItems = localStorage.getItem('menu_items'); const savedSettings = localStorage.getItem('menu_settings'); if (savedItems) setItems(JSON.parse(savedItems)); else setItems(initialDataSeed); if (savedSettings) { const s = JSON.parse(savedSettings); setMenuTitle(s.menuTitle); setMenuSubtitle(s.menuSubtitle); setAdminCode(s.adminCode); setStockCode(s.stockCode); setCategoryOrder(s.categoryOrder || []); } setLoading(false); };
  const saveLocalData = (n) => { setItems(n); localStorage.setItem('menu_items', JSON.stringify(n)); };
  const saveLocalSettings = (k, v) => { if (k === 'orderOptions') setOrderOptions(v); if (k === 'menuTitle') setMenuTitle(v); if (k === 'menuSubtitle') setMenuSubtitle(v); if (k === 'adminCode') setAdminCode(v); if (k === 'stockCode') setStockCode(v); if (k === 'categoryOrder') setCategoryOrder(v); const s = JSON.parse(localStorage.getItem('menu_settings') || '{}'); const n = { ...s, [k]: v, menuTitle: k==='menuTitle'?v:menuTitle, menuSubtitle: k==='menuSubtitle'?v:menuSubtitle, adminCode: k==='adminCode'?v:adminCode, stockCode: k==='stockCode'?v:stockCode, categoryOrder: k==='categoryOrder'?v:categoryOrder, orderOptions: k==='orderOptions'?v:orderOptions }; localStorage.setItem('menu_settings', JSON.stringify(n)); };
  useEffect(() => { if (isOnline) { const initAuth = async () => { try { if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) await signInWithCustomToken(auth, __initial_auth_token); else await signInAnonymously(auth); } catch (error) { setFirebaseError("Lỗi đăng nhập: " + error.message); } }; initAuth(); const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u)); return () => unsubscribe(); } else { loadLocalData(); } }, [isOnline]);
  useEffect(() => { if (isOnline && user) { const itemsRef = collection(db, 'artifacts', appId, 'public', 'data', 'menuItems'); const q = query(itemsRef, orderBy('order')); const unsubItems = onSnapshot(q, (snapshot) => { if (snapshot.empty) initialDataSeed.forEach(item => addDoc(itemsRef, item)); else setItems(snapshot.docs.map(d => { const data = d.data(); const categories = Array.isArray(data.categories) ? data.categories : (data.category ? [data.category] : ["Khác"]); return { ...data, categories, id: d.id }; })); setLoading(false); }, (err) => { setFirebaseError(err.message); setLoading(false); }); const settingsRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'global'); const unsubSettings = onSnapshot(settingsRef, (snap) => { if (snap.exists()) { const data = snap.data(); setMenuTitle(data.menuTitle || "Thực Đơn"); setMenuSubtitle(data.menuSubtitle || "..."); setAdminCode(data.adminCode || '150106'); setStockCode(data.stockCode || '1501'); setCategoryOrder(data.categoryOrder || []); setOrderOptions(data.orderOptions || defaultOrderOptions); } else { setDoc(settingsRef, { menuTitle: "Thực Đơn", menuSubtitle: "...", adminCode: '150106', stockCode: '1501', categoryOrder: [], orderOptions: defaultOrderOptions }); } }); let unsubOrders = () => {}; if (isStockEditing) { const ordersRef = collection(db, 'artifacts', appId, 'public', 'data', 'orders'); const qOrders = query(ordersRef, orderBy('createdAt', 'desc')); unsubOrders = onSnapshot(qOrders, (snapshot) => setOrders(snapshot.docs.map(d => ({ ...d.data(), id: d.id })))); } return () => { unsubItems(); unsubSettings(); unsubOrders(); }; } }, [isOnline, user, isStockEditing]);
  
  // HANDLERS
  const handleAssignGroup = async (orderIds, groupName) => {
    if (!isOnline) return;
    try {
        const batch = writeBatch(db);
        orderIds.forEach(id => {
            const ref = doc(db, 'artifacts', appId, 'public', 'data', 'orders', id);
            if (groupName === null) {
              batch.update(ref, { groupName: deleteField() });
            } else {
              batch.update(ref, { groupName: groupName });
            }
        });
        await batch.commit();
    } catch(e) { console.error(e); }
  };
  
  const handleUpdateOrderNote = async (orderId, field, value) => { if (isOnline) { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', orderId), { [field]: value }); } };
  const handleCheckout = async (orderTag, customerInfo, isStaffOrder = false) => { if (!isOnline) return alert("Cần chế độ Online!"); if (!orderTag) { alert("Vui lòng chọn Bàn hoặc Hình thức!"); return; } const selectedOption = orderOptions.find(o => o.label === orderTag); if (selectedOption?.requiredFields) { for (const field of selectedOption.requiredFields) { if (!customerInfo[field] || !customerInfo[field].trim()) { alert(`Vui lòng nhập ${field}!`); return; } } } for (const cartItem of cart) { const currentItem = items.find(i => i.id === cartItem.id); if (!currentItem || currentItem.quantity < cartItem.quantity) { alert(`Món "${cartItem.name}" không đủ số lượng.`); return; } } const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0); const status = isStaffOrder ? 'confirmed' : 'new'; const orderData = { items: cart, total, createdAt: serverTimestamp(), status: status, paymentStatus: 'unpaid', customerId: user ? user.uid : 'guest', orderType: orderTag, customerInfo: customerInfo }; try { const batch = writeBatch(db); batch.set(doc(collection(db, 'artifacts', appId, 'public', 'data', 'orders')), orderData); cart.forEach(cartItem => { const itemRef = doc(db, 'artifacts', appId, 'public', 'data', 'menuItems', String(cartItem.id)); const currentItem = items.find(i => i.id === cartItem.id); if (currentItem) batch.update(itemRef, { quantity: Math.max(0, currentItem.quantity - cartItem.quantity) }); }); await batch.commit(); setCart([]); localStorage.removeItem('user_cart'); setIsCartOpen(false); if(isStaffOrder) setStockTab('payments'); else alert("Đặt món thành công!"); } catch (e) { alert("Lỗi đặt món: " + e.message); } };
  const handleConfirmOrder = async (orderId) => { if (!isOnline) return; try { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', orderId), { status: 'confirmed', paymentStatus: 'unpaid' }); } catch (e) { alert("Lỗi: " + e.message); } };
  
  // LOGIC XÓA ĐƠN HÀNG (MỚI)
  const handleDeleteOrder = (orderIds, allItemsToRestore) => {
    // Thay vì confirm(), ta mở Modal
    setDeleteModal({ isOpen: true, orderIds, items: allItemsToRestore });
  };
  
  const handleDeletePaymentOrder = (orderIds, allItemsToRestore) => {
    const code = prompt("Nhập mã Admin để xóa hóa đơn:");
    if (code === adminCode) {
       // Sau khi nhập đúng code, mở Modal để chọn cách hoàn kho
       setDeleteModal({ isOpen: true, orderIds, items: allItemsToRestore });
    } else if (code !== null) {
       alert("Sai mã Admin!");
    }
  };

  // HÀM THỰC THI XÓA (GỌI BỞI MODAL)
  const executeDeleteAction = async (action) => {
    const { orderIds, items: allItemsToRestore } = deleteModal;
    
    // Nếu chọn THOÁT
    if (action === 'EXIT') {
      setDeleteModal({ ...deleteModal, isOpen: false });
      return;
    }

    try {
      if (isOnline) {
        const batch = writeBatch(db);
        
        // Nếu chọn HOÀN ĐƠN (RESTOCK), thì cộng lại kho
        if (action === 'RESTOCK' && allItemsToRestore) {
          allItemsToRestore.forEach(item => {
            const itemRef = doc(db, 'artifacts', appId, 'public', 'data', 'menuItems', String(item.id));
            batch.update(itemRef, { quantity: increment(item.quantity) });
          });
        }
        // Nếu chọn KHÔNG HOÀN ĐƠN (NO_RESTOCK), bỏ qua đoạn cộng kho trên

        orderIds.forEach(id => {
          batch.delete(doc(db, 'artifacts', appId, 'public', 'data', 'orders', id));
        });
        
        await batch.commit();
        setDeleteModal({ isOpen: false, orderIds: [], items: [] });
      }
    } catch (e) {
      alert("Lỗi: " + e.message);
    }
  };

  const handleUpdatePaymentStatus = async (orderId, newStatus) => { if (!isOnline) return; try { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', orderId), { paymentStatus: newStatus }); } catch (e) { alert("Lỗi: " + e.message); } };
  const handleInitiateAddToCart = (item, size) => { if (!size) return alert("Vui lòng chọn size trước!"); setPendingItem({ item, size }); };
  const handleConfirmAddToCart = (cartItem, startRect) => { setCart(prev => { const idx = prev.findIndex(i => i.id === cartItem.id && i.sizeName === cartItem.sizeName && i.note === cartItem.note); if(idx >= 0) { return prev.map((item, i) => i === idx ? { ...item, quantity: item.quantity + cartItem.quantity } : item); } return [...prev, cartItem]; }); setPendingItem(null); if (startRect && cartButtonRef.current) { const targetRect = cartButtonRef.current.getBoundingClientRect(); setFlyingAnimations(prev => [...prev, { id: Date.now(), startRect, targetRect, image: cartItem.image }]); } };
  const handleRemoveFromCart = (i) => { const n = [...cart]; n.splice(i, 1); setCart(n); };
  const handleUpdateCartQuantity = (i, d) => { setCart(prev => prev.map((item, idx) => { if (idx === i) { const newQty = Math.max(1, item.quantity + d); return { ...item, quantity: newQty }; } return item; })); };
  const handleUpdateItem = async (id, field, value) => { if(isOnline) await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'menuItems', String(id)), {[field]: value}); else { const n = items.map(i => i.id === id ? { ...i, [field]: value } : i); saveLocalData(n); }};
  const handleSaveTagSettings = async (newOptions) => { if (isOnline) { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'global'), { orderOptions: newOptions }); } else { saveLocalSettings('orderOptions', newOptions); } setShowTagSettings(false); };
  const handleAddNewItem = async (targetCategory = "Khác") => { const minOrder = items.length > 0 ? Math.min(...items.map(i => i.order || 0)) : 0; const newItem = { name: "Món Mới", categories: [targetCategory], image: "https://via.placeholder.com/400x300?text=New+Food", quantity: 10, description: "Mô tả...", sizes: [{ name: "S", price: 0 }], order: items.length > 0 ? Math.min(...items.map(i => i.order || 0)) - 1 : 0 }; if(isOnline) await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'menuItems'), newItem); else { saveLocalData([{ ...newItem, id: String(Date.now()) }, ...items]); }};
  const handleDeleteItem = async (id) => { if(confirm("Xóa?") && isOnline) await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'menuItems', String(id))); else saveLocalData(items.filter(i => i.id !== id)); };
  const handleRenameCategory = async (oldName, newName) => { if (!newName.trim() || !isOnline) return; const batch = writeBatch(db); items.forEach(item => { if ((item.categories || []).includes(oldName)) { const ref = doc(db, 'artifacts', appId, 'public', 'data', 'menuItems', String(item.id)); const newCats = item.categories.map(c => c === oldName ? newName : c); batch.update(ref, { categories: newCats }); } }); await batch.commit(); const newOrder = categoryOrder.map(c => c === oldName ? newName : c); handleUpdateSettings('categoryOrder', newOrder); if(activeCategory === oldName) setActiveCategory(newName); };
  const handleDeleteCategory = async (categoryName) => { if (confirm("Xóa danh mục?") && isOnline) { const batch = writeBatch(db); items.forEach(item => { if ((item.categories || []).includes(categoryName)) { const ref = doc(db, 'artifacts', appId, 'public', 'data', 'menuItems', String(item.id)); const newCats = item.categories.filter(c => c !== categoryName); if (newCats.length === 0) newCats.push("Khác"); batch.update(ref, { categories: newCats }); } }); await batch.commit(); handleUpdateSettings('categoryOrder', categoryOrder.filter(c => c !== categoryName)); if(activeCategory === categoryName) setActiveCategory("Tất cả"); } };
  
  const handleDragStart = (e, id) => { if (!isEditing) return; dragItem.current = id; e.target.style.opacity = '0.5'; };
  const handleDragEnter = (e, id) => { if (!isEditing) return; dragOverItem.current = id; };
  const handleDragEnd = async (e) => { if (!isEditing) return; e.target.style.opacity = '1'; if (!dragItem.current || !dragOverItem.current || dragItem.current === dragOverItem.current) return; const dI = items.findIndex(i => i.id === dragItem.current); const hI = items.findIndex(i => i.id === dragOverItem.current); if (dI >= 0 && hI >= 0 && isOnline) { const batch = writeBatch(db); batch.update(doc(db, 'artifacts', appId, 'public', 'data', 'menuItems', String(items[dI].id)), { order: items[hI].order }); batch.update(doc(db, 'artifacts', appId, 'public', 'data', 'menuItems', String(items[hI].id)), { order: items[dI].order }); await batch.commit(); } dragItem.current = null; dragOverItem.current = null; };
  const handleCatDragStart = (e, index) => { if (!isEditing) return; dragCat.current = index; e.target.style.opacity = '0.5'; };
  const handleCatDragEnter = (e, index) => { if (!isEditing) return; dragOverCat.current = index; };
  const handleCatDragEnd = async (e) => { if (!isEditing) return; e.target.style.opacity = '1'; if (dragCat.current === undefined || dragOverCat.current === undefined || dragCat.current === dragOverCat.current) return; const c = [...sortedCategories]; const item = c[dragCat.current]; c.splice(dragCat.current, 1); c.splice(dragOverCat.current, 0, item); setCategoryOrder(c); handleUpdateSettings('categoryOrder', c); dragCat.current = null; dragOverCat.current = null; };

  const handleToggleEdit = () => { if(isStockEditing) setIsStockEditing(false); if(isEditing) setIsEditing(false); else { const i = prompt("Admin Code:"); if(i===adminCode) setIsEditing(true); else if(i) alert("Sai!"); }};
  const handleToggleStockEdit = () => { if(isEditing) setIsEditing(false); if(isStockEditing) { setIsStockEditing(false); setViewOrders(false); } else { const i = prompt("Kho Code:"); if(i===stockCode) { setIsStockEditing(true); setStockTab('inventory'); } else if(i) alert("Sai!"); }};
  const handleChangePassword = (t) => { const c = t==='admin'?adminCode:stockCode; const i = prompt("Code cũ:"); if(i!==c) return alert("Sai."); const n = prompt("Code mới:"); if(n && n.length>=4) { if(t==='admin') setAdminCode(n); else setStockCode(n); handleUpdateSettings(t==='admin'?'adminCode':'stockCode', n); alert("OK"); }};

  const derivedCategories = [...new Set(items.flatMap(i => i.categories || []))];
  const sortedCategories = derivedCategories.sort((a, b) => { const iA = categoryOrder.indexOf(a), iB = categoryOrder.indexOf(b); if (iA !== -1 && iB !== -1) return iA - iB; if (iA !== -1) return -1; if (iB !== -1) return 1; return a.localeCompare(b); });
  const categoriesToRender = ["Tất cả", ...sortedCategories];
  const filteredItems = activeCategory === "Tất cả" ? items : items.filter(item => (item.categories || []).includes(activeCategory));

  // TÍNH TOÁN SỐ LƯỢNG ĐƠN MỚI
  const newOrderCount = orders.filter(o => o.status === 'new').length;

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-blue-500"/></div>;

  return (
    <div className="min-h-screen bg-slate-50 text-gray-800 font-sans w-full pb-20">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap'); :root { font-family: 'Plus Jakarta Sans', sans-serif; } html, body { margin: 0; padding: 0; width: 100%; overflow-x: hidden; } #root { max-width: none; width: 100%; margin: 0; padding: 0; } .no-scrollbar::-webkit-scrollbar { display: none; } .custom-scrollbar::-webkit-scrollbar { width: 4px; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }`}</style>
      
      {showTagSettings && <TagSettingsModal options={orderOptions} onSave={handleSaveTagSettings} onClose={() => setShowTagSettings(false)} />}
      
      {/* RENDER MODAL XÓA ĐƠN KHI ĐƯỢC KÍCH HOẠT */}
      {deleteModal.isOpen && (
        <DeleteConfirmModal 
            count={deleteModal.orderIds.length} 
            onConfirm={executeDeleteAction} 
            onClose={() => executeDeleteAction('EXIT')} 
        />
      )}

      {flyingAnimations.map(anim => <FlyingItem key={anim.id} startRect={anim.startRect} targetRect={anim.targetRect} image={anim.image} onComplete={() => setFlyingAnimations(prev => prev.filter(a => a.id !== anim.id))} />)}
      {pendingItem && <ItemDetailModal data={pendingItem} onClose={() => setPendingItem(null)} onConfirm={handleConfirmAddToCart} />}
      {isCartOpen && <CartModal cart={cart} orderOptions={orderOptions} onUpdateQuantity={handleUpdateCartQuantity} onRemove={handleRemoveFromCart} onCheckout={(tag, info) => handleCheckout(tag, info, isStockEditing && stockTab === 'pos')} onClose={() => setIsCartOpen(false)} items={items} />}
      {!isEditing && (!isStockEditing || stockTab === 'pos') && <ShoppingBagIcon count={cart.length} onClick={() => setIsCartOpen(true)} />}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <header className="flex flex-col md:flex-row justify-between items-end md:items-center mb-12 border-b border-gray-200 pb-8">
          <div className="w-full md:w-auto">
            {isEditing ? (
              <div className="flex flex-col gap-2 w-full md:w-[500px]">
                <input value={menuTitle} onChange={(e) => { setMenuTitle(e.target.value); handleUpdateSettings('menuTitle', e.target.value); }} className="text-4xl md:text-5xl font-extrabold uppercase mb-1 border-2 border-dashed border-gray-300 rounded-lg p-2 bg-transparent outline-none"/>
                <input value={menuSubtitle} onChange={(e) => { setMenuSubtitle(e.target.value); handleUpdateSettings('menuSubtitle', e.target.value); }} className="text-gray-500 text-lg border-2 border-dashed border-gray-300 rounded-lg p-2 bg-transparent outline-none w-full"/>
              </div>
            ) : (
              <div>
                <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight uppercase mb-2">{menuTitle}</h1>
                <p className="text-gray-500 text-lg font-medium">{menuSubtitle}</p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center mt-6 md:mt-0 gap-3">
             {isEditing && (
              <>
                <button onClick={() => setShowTagSettings(true)} className="px-4 py-2 text-sm font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-full flex items-center transition-colors"><Settings size={14} className="mr-2"/> Cấu hình</button>
                <button onClick={() => handleChangePassword('admin')} className="px-4 py-2 text-sm font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full flex items-center"><Key size={14} className="mr-2"/> Mã Admin</button>
              </>
             )}
             {isStockEditing && (
              <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
                <button onClick={() => setStockTab('inventory')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${stockTab === 'inventory' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>📦 Kho hàng</button>
                <button onClick={() => setStockTab('new_orders')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all relative ${stockTab === 'new_orders' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                  🔔 Đơn mới
                  {newOrderCount > 0 && <span className="ml-2 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">{newOrderCount}</span>}
                </button>
                <button onClick={() => setStockTab('pos')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${stockTab === 'pos' ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>⚡ Tạo đơn</button>
                <button onClick={() => setStockTab('payments')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${stockTab === 'payments' ? 'bg-white text-emerald-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>💰 Thanh toán</button>
              </div>
             )}
             <button onClick={handleToggleStockEdit} disabled={isEditing} className={`px-5 py-2.5 text-sm font-bold rounded-full transition-all flex items-center shadow-sm ${isStockEditing ? "bg-blue-600 text-white" : isEditing ? "opacity-30 cursor-not-allowed bg-gray-100" : "bg-white text-blue-600 border border-blue-200 hover:bg-blue-50"}`}>{isStockEditing ? "Thoát Kho" : "Kho hàng"}</button>
             <button onClick={handleToggleEdit} disabled={isStockEditing} className={`px-5 py-2.5 text-sm font-bold rounded-full transition-all flex items-center shadow-sm ${isEditing ? "bg-gray-900 text-white" : isStockEditing ? "opacity-30 cursor-not-allowed bg-gray-100" : "bg-white text-gray-900 border border-gray-200 hover:bg-gray-50"}`}>{isEditing ? "Hoàn tất" : "Quản lý"}</button>
          </div>
        </header>

        {isStockEditing ? (
          <div className="animate-in fade-in duration-300">
            {stockTab === 'inventory' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {filteredItems.map((item) => (
                  <FoodCard key={item.id} item={item} categories={categoriesToRender} isEditing={false} isStockEditing={true} onUpdate={handleUpdateItem} onDelete={handleDeleteItem} />
                ))}
              </div>
            )}
            {stockTab === 'new_orders' && (
              <NewOrderList orders={orders.filter(o => o.status === 'new')} orderOptions={orderOptions} onConfirmOrder={handleConfirmOrder} onDeleteOrder={handleDeleteOrder} onUpdateOrderNote={handleUpdateOrderNote} onAssignGroup={handleAssignGroup} />
            )}
            {stockTab === 'payments' && (
              <PaymentList 
                orders={orders.filter(o => o.status === 'confirmed' || o.paymentStatus === 'paid')} 
                orderOptions={orderOptions}
                onUpdatePaymentStatus={handleUpdatePaymentStatus} 
                onDeleteOrder={handleDeletePaymentOrder} // DÙNG HÀM XÓA CÓ BẢO MẬT
                onUpdateOrderNote={handleUpdateOrderNote}
                onAssignGroup={handleAssignGroup}
              />
            )}
            {stockTab === 'pos' && (
              <>
                <nav className="mb-12 overflow-x-auto no-scrollbar pb-2 p-4 -mx-4">
                  <div className="flex space-x-3 min-w-max items-center">
                    {categoriesToRender.map((cat) => (
                       <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-6 py-2.5 text-sm font-bold rounded-full transition-all duration-300 border-2 ${activeCategory === cat ? "bg-gray-900 text-white border-gray-900 shadow-lg scale-105" : "bg-white text-gray-500 border-transparent hover:bg-gray-100"}`}>{cat}</button>
                    ))}
                  </div>
                </nav>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                  {filteredItems.map((item) => (
                    <FoodCard key={item.id} item={item} categories={categoriesToRender} isEditing={false} isStockEditing={false} onUpdate={handleUpdateItem} onDelete={handleDeleteItem} onDragStart={() => {}} onDragEnter={() => {}} onDragEnd={() => {}} onInitiateAddToCart={handleInitiateAddToCart} />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            <nav className="mb-12 overflow-x-auto no-scrollbar pb-2 p-4 -mx-4">
              <div className="flex space-x-3 min-w-max items-center">
                {categoriesToRender.map((cat, index) => {
                  const isAll = cat === "Tất cả";
                  const sortIndex = isAll ? -1 : sortedCategories.indexOf(cat);
                  return (
                    <div key={cat} className="flex items-center" draggable={isEditing && !isAll} onDragStart={(e) => handleCatDragStart(e, sortIndex)} onDragEnter={(e) => handleCatDragEnter(e, sortIndex)} onDragEnd={handleCatDragEnd} onDragOver={(e) => e.preventDefault()} style={{ cursor: isEditing && !isAll ? 'move' : 'default' }}>
                      {isEditing && !isAll ? (
                        <div className="flex items-center bg-white border-2 border-blue-100 rounded-full px-3 py-1.5 mr-2 focus-within:border-blue-500 shadow-sm"><Move size={12} className="mr-2 text-gray-400 cursor-move"/><input value={cat} onChange={(e) => handleRenameCategory(cat, e.target.value)} className="bg-transparent outline-none text-sm font-bold w-24 text-center text-blue-700"/><button onClick={() => handleDeleteCategory(cat)} className="ml-2 p-1 text-gray-400 hover:text-red-500 rounded-full"><X size={14}/></button></div>
                      ) : (
                        <button onClick={() => setActiveCategory(cat)} className={`px-6 py-2.5 text-sm font-bold rounded-full transition-all duration-300 border-2 ${activeCategory === cat ? "bg-gray-900 text-white border-gray-900 shadow-lg scale-105" : "bg-white text-gray-500 border-transparent hover:bg-gray-100"}`}>{cat}</button>
                      )}
                    </div>
                  )
                })}
                {isEditing && <button onClick={() => { const newCat = prompt("Tên danh mục mới:"); if (newCat) handleAddNewItem(newCat); }} className="px-6 py-2.5 text-sm font-bold border-2 border-dashed border-gray-300 text-gray-500 hover:border-blue-500 hover:text-blue-600 rounded-full flex items-center"><Plus size={16} className="mr-1"/> Thêm danh mục</button>}
              </div>
            </nav>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
              {filteredItems.map((item) => (
                <FoodCard key={item.id} item={item} categories={categoriesToRender} isEditing={isEditing} isStockEditing={isStockEditing} onUpdate={handleUpdateItem} onDelete={handleDeleteItem} onDragStart={(e, id) => { if (!isEditing) return; dragItem.current = id; e.target.style.opacity = '0.5'; }} onDragEnter={(e, id) => { if (!isEditing) return; dragOverItem.current = id; }} onDragEnd={handleDragEnd} onInitiateAddToCart={handleInitiateAddToCart} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}