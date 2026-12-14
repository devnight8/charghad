import { ImageResponse } from 'next/og';
import { createElement } from 'react';

export async function GET(request: Request, {params}: {params:Promise<{size:string}>}) {
  const size = (await params).size === '192' ? 192 : 512;
  return new ImageResponse(createElement('div',{style:{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center',background:'#e4097f',color:'white',fontSize:size*0.6}},'C'),{width:size,height:size});
}
