/** Restricted QR Code Model 2, version 3-L, byte mode, fixed mask 0.
 * Only ASCII shelter IDs; 55 data and 15 Reed-Solomon codewords in one block.
 * No URLs, personal information, network or scanning service.
 */
export const shelterIdPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export function shelterPayload(id:string){if(!shelterIdPattern.test(id))throw Error("Invalid shelter ID");return "SAPICE:"+id;}
function multiply(a:number,b:number){
 let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((b>>>i)&1)*a;}return z;
}
function ecc(data:number[]){
 const divisor=Array<number>(15).fill(0);divisor[14]=1;
 let root=1;
 for(let i=0;i<15;i++){for(let j=0;j<15;j++){divisor[j]=multiply(divisor[j],root);if(j<14)divisor[j]^=divisor[j+1];}root=multiply(root,2);}
 const remainder=Array<number>(15).fill(0);
 for(const byte of data){const factor=byte^remainder.shift()!;remainder.push(0);for(let i=0;i<15;i++)remainder[i]^=multiply(divisor[i],factor);}
 return remainder;
}
export function shelterQr(id:string):boolean[][]{
 const payload=shelterPayload(id),bits:number[]=[];
 const append=(v:number,n:number)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1);};
 append(4,4);append(payload.length,8);
 for(const c of payload)append(c.charCodeAt(0),8);
 append(0,Math.min(4,440-bits.length));while(bits.length%8)bits.push(0);
 const data:number[]=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));
 for(let i=0;data.length<55;i++)data.push(i%2?0x11:0xec);
 const code=[...data,...ecc(data)];
 const size=29,m=Array.from({length:size},()=>Array<boolean>(size).fill(false)),f=Array.from({length:size},()=>Array<boolean>(size).fill(false));
 const set=(x:number,y:number,v:boolean)=>{if(x>=0&&y>=0&&x<size&&y<size){m[y][x]=v;f[y][x]=true;}};
 for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
 for(const [cx,cy] of [[3,3],[size-4,3],[3,size-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);}
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(22+dx,22+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 // Format bits for error correction L, mask 0 (BCH + format XOR).
 const format=0x77c4;const bit=(i:number)=>((format>>>i)&1)!==0;
 for(let i=0;i<=5;i++)set(8,i,bit(i));
 set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));
 for(let i=9;i<15;i++)set(14-i,8,bit(i));
 for(let i=0;i<8;i++)set(size-1-i,8,bit(i));
 for(let i=8;i<15;i++)set(8,size-15+i,bit(i));
 set(8,size-8,true);
 let k=0;
 for(let right=size-1;right>=1;right-=2){
  if(right===6)right=5;
  for(let vert=0;vert<size;vert++){
   const y=((right+1)&2)===0?size-1-vert:vert;
   for(let j=0;j<2;j++){
    const x=right-j;if(f[y][x])continue;
    const value=k<code.length*8?((code[k>>>3]>>>(7-(k&7)))&1)!==0:false;
    m[y][x]=value!==((x+y)%2===0);k++;
   }
  }
 }
 if(k!==567)throw Error("QR layout mismatch");
 return m;
}
export function shelterQrSvg(id:string){
 const matrix=shelterQr(id);
 const path=matrix.flatMap((row,y)=>row.flatMap((v,x)=>v?["M"+(x+4)+" "+(y+4)+"h1v1h-1z"]:[])).join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 37 37" width="370" height="370" shape-rendering="crispEdges"><title>'+shelterPayload(id)+'</title><rect width="37" height="37" fill="white"/><path d="'+path+'" fill="black"/></svg>';
}
