/* An opened empty section, or an empty page, says so plainly under the section's own drawing. */
(()=>{
 'use strict';
 const teddy='<circle cx="12" cy="13" r="7"/><circle cx="6" cy="6.5" r="2.5"/><circle cx="18" cy="6.5" r="2.5"/><path d="M9.5 12h.01M14.5 12h.01M10 16c1 1 3 1 4 0"/>';
 const bottle='<path d="M10 6V4a2 2 0 0 1 4 0v2M8.5 6h7v3h-7zM8.5 9h7A1.5 1.5 0 0 1 17 10.5V19a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8.5A1.5 1.5 0 0 1 8.5 9ZM7 13h3M7 17h3"/>';
 const perfume='<path d="M10 3h4v3h-4zM9 6h6v3H9zM9 15h6"/><rect x="5" y="9" width="14" height="12" rx="3"/>';
 const wheels='<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/>';
 const car='<path d="M3 16v-3.5l2.2-1L7.5 7h8l3 4.5 2.5 1V16h-2.2M14.8 16H9.2M5.2 16H3M5.2 11.5h13.3M12 7v4.5"/><circle cx="7.2" cy="16.5" r="2"/><circle cx="16.8" cy="16.5" r="2"/>';
 const motorcycle=wheels+'<path d="M5.5 16.5 9 11h6l3.5 5.5M9 16.5h5.5M15 11l-2-4h3M4.5 10H9l1.5 1"/>';
 const paths={
  'المركبات':motorcycle,'سيارات':car,'قطع غيار سيارات':car,
  'دراجات نارية':motorcycle,
  'قطع غيار دراجات':'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 3.5V10M12 14v6.5M3.5 12H10M14 12h6.5M6 6l4.6 4.6M13.4 13.4 18 18M18 6l-4.6 4.6M10.6 13.4 6 18"/>',
  'دراجات كهربائية':wheels+'<path d="M5.5 16.5h7L15.5 7h2l1 9.5M14 7h2M9.5 3.5 7 8h3.5L8.5 12"/>',
  'دراجات هوائية':wheels+'<path d="M5.5 16.5 9 9.5h6l3.5 7M9 9.5l3 7H5.5M12 16.5l3-7-.8-3H17M7.5 7.5h3"/>',
  'مواد غذائية':'<path d="M8 3h8v3H8zM7.5 6h9A1.5 1.5 0 0 1 18 7.5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7.5A1.5 1.5 0 0 1 7.5 6ZM6 11h12M6 17h12"/>',
  'خضار وفواكه':'<path d="M12 8c-2-2-7-1.5-7 4 0 4 3 9 5 9 1 0 1-.6 2-.6s1 .6 2 .6c2 0 5-5 5-9 0-5.5-5-6-7-4ZM12 8c0-2 1-4 3-5"/>',
  'تمور':'<path d="M12 21c-.5-5 0-8 0-11M9 21h6M12 10C9 6 5 7 3.5 10c3-1 6-1 8.5 0ZM12 10c3-4 7-3 8.5 0-3-1-6-1-8.5 0ZM12 10C11 6 8 4 6 4c1 3 3 5 6 6ZM12 10c1-4 4-6 6-6-1 3-3 5-6 6Z"/>',
  'ملابس':'<path d="M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0Z"/>',
  'أحذية':'<path d="M3 8v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2c0-2-1.5-3-4-3.5S12 9 11 7c-2 2-5 2-8 1ZM3 15h18M12.2 9.5l-1.7 1M14.5 11.5l-1.5 1.2"/>',
  'مشروبات':'<path d="M6 8h12l-1.5 13h-9ZM5 8h14M12 8l1-5 3-1M7 13h10"/>',
  'عطور وتجميل':perfume,'عطور':perfume,
  'مكياج':'<path d="M9.5 11V7l5-4v8M8.5 11h7v4h-7zM7.5 15h9v6h-9z"/>',
  'عناية بالبشرة':'<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11ZM9 14a3 3 0 0 0 3 3"/>',
  'عناية بالشعر':'<path d="M4 5h16v5H4zM6 10v9M9 10v9M12 10v9M15 10v9M18 10v9"/>',
  'أجهزة':'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  'حاسبات وتابلت':'<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19"/>',
  'أجهزة كهربائية':'<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><circle cx="12" cy="13.5" r="4.5"/><path d="M8 6.2h.01M11 6.2h.01M10 14c1-1 3 1 4 0"/>',
  'تلفزيونات':'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  'أثاث':'<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2"/>',
  'منزلية':'<path d="M5 10v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7M3 10h18M9 6.5c0-1.5 1.5-1.5 1.5-3M13.5 6.5c0-1.5 1.5-1.5 1.5-3"/>',
  'مجوهرات وإكسسوارات':'<path d="M7 4h10l4 5-9 11L3 9ZM3 9h18M9.5 9 12 20l2.5-11L12 4Z"/>',
  'ساعات':'<circle cx="12" cy="12" r="5.5"/><path d="M12 9.5V12l1.8 1.2M9 7l.6-4h4.8l.6 4M9 17l.6 4h4.8l.6-4"/>',
  'ألعاب أطفال':teddy,'دمى':teddy,
  'ألعاب تعليمية':'<rect x="4" y="12" width="8" height="8" rx="1.5"/><rect x="12" y="12" width="8" height="8" rx="1.5"/><rect x="8" y="4" width="8" height="8" rx="1.5"/>',
  'ألعاب إلكترونية':'<path d="M7 7.5h10a5 5 0 0 1 4.6 6l-.6 2.7a2 2 0 0 1-3.6.7L15.5 14.5h-7l-1.9 2.4a2 2 0 0 1-3.6-.7l-.6-2.7A5 5 0 0 1 7 7.5ZM8 9.7v3M6.5 11.2h3M15.5 10.2h.01M17.5 12h.01"/>',
  'ألعاب خارجية':'<circle cx="12" cy="12" r="9"/><path d="M12 3c-4 5-4 13 0 18M12 3c4 5 4 13 0 18M3 12h18"/>',
  'مستلزمات أطفال':bottle,'تغذية الأطفال':bottle,
  'حفاضات':'<path d="M3 7h18v3c-3 0-6 3-6 7H9c0-4-3-7-6-7ZM7 7v2.5M17 7v2.5"/>',
  'عربات ومقاعد':'<path d="M4 11a8 8 0 0 1 8-8v8ZM4 11h15l-2 5H7ZM19 11l1.5-4H23"/><circle cx="8.5" cy="19.5" r="1.5"/><circle cx="15.5" cy="19.5" r="1.5"/>',
  'مستلزمات الرضاعة':'<circle cx="12" cy="6" r="3"/><path d="M5 12c3-2.5 11-2.5 14 0-3 2-11 2-14 0Z"/><circle cx="12" cy="17.5" r="3.5"/>',
  'كتب وقرطاسية':'<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2ZM12 6v14"/>',
  'قطع سيارات':'<path d="M4 17v-4l2-6a2 2 0 0 1 2-1.5h8A2 2 0 0 1 18 7l2 6v4ZM4 13h16M6.5 17v2M17.5 17v2M7.5 15h.01M16.5 15h.01"/>',
  'إطارات وبطاريات':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
  'مواد بناء وأدوات':'<path d="M4 5h9c3 0 5 1.5 6 4h-6H4ZM8.5 9v12h3.5V9"/>',
  'رياضة':'<circle cx="12" cy="12" r="9"/><path d="m12 8 3.8 2.8-1.5 4.4H9.7l-1.5-4.4ZM12 8V3M15.8 10.8l4.8-1.6M14.3 15.2l3 4M9.7 15.2l-3 4M8.2 10.8 3.4 9.2"/>',
  'حقائب':'<path d="M5 9h14l1.5 11h-17ZM8.5 9V7a3.5 3.5 0 0 1 7 0v2M8.5 12.5h.01M15.5 12.5h.01"/>',
  'نظارات':'<circle cx="6.5" cy="14.5" r="3.5"/><circle cx="17.5" cy="14.5" r="3.5"/><path d="M10 14c1-1 3-1 4 0M3 13.5l2-7M21 13.5l-2-7"/>',
  'منتجات تنظيف':'<path d="M9 3h6v3H9zM15 4h3l1 3M9 6v3l-2 3v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-8l-2-3V6M7 14h10"/>',
  'مستلزمات حيوانات':'<circle cx="6" cy="10" r="1.9"/><circle cx="18" cy="10" r="1.9"/><circle cx="9.5" cy="5.5" r="1.9"/><circle cx="14.5" cy="5.5" r="1.9"/><path d="M12 11c-3 0-5.5 4-5 6.5.4 2 3 1.5 5 1.5s4.6.5 5-1.5c.5-2.5-2-6.5-5-6.5Z"/>',
  'زراعة وحدائق':'<path d="M7 14h10l-1.5 7h-7ZM12 14V8M12 9c0-3 2-5 6-5 0 3.5-2.5 5-6 5ZM12 11c0-2.5-2-4-5.5-4 0 3 2.5 4 5.5 4Z"/>'
 };
 const box='<path d="M4 8l8-4 8 4v8l-8 4-8-4ZM4 8l8 4 8-4M12 12v8"/>';
 const symbols={
  offer:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9ZM9 15l5-5M9.3 10.3h.01M13.7 14.7h.01"/>',
  used:'<path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4"/>',
  store:'<path d="M4 10v9h16v-9M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/>'
 };
 const svg=(path,size)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
 // A subsection without its own drawing wears its section's.
 const icon=(name,parent='',size=26)=>svg(symbols[name]||paths[name]||paths[parent]||box,size);
 function empty({symbol,parent,title,note,button},esc){
  return `<div class="rm-empty" role="status"><span class="rm-icon">${icon(symbol,parent,34)}</span><h2>${esc(title)}</h2><p>${esc(note)}</p>${button?`<button type="button" class="rm-invite" data-a="${button.action}">${esc(button.label)}</button>`:''}</div>`;
 }
 window.SouqRooms={icon,empty};
})();
