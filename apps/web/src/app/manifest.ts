import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name:'حجاب‌سرای چارقد', short_name:'چارقد', lang:'fa', dir:'rtl',
    start_url:'/', display:'standalone', background_color:'#ffffff', theme_color:'#e4097f',
    icons:[192,512].map(size=>({src:'/app-icon/'+size, sizes:size+'x'+size, type:'image/png'})),
  };
}
