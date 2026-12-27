// Bookkeep the storage requested by the main WebGL renderer. No synchronous
// hardware queries, object retention or per-frame walks of the scene. This
// excludes driver overhead, the browser's swap chain and other GL contexts.
export function storageBytes(bytes,width,height,levels=1){
 let size=0
 for(let i=0;i<levels;i++){
  size+=width*height*bytes
  width=Math.max(1,width>>1);height=Math.max(1,height>>1)
 }
 return size
}
export function gpuStorage(gl){
 const pixel=new Map()
 for(const [bytes,names] of [
  [1,'R8 R8UI R8I'],[2,'RG8 R16F R16UI DEPTH_COMPONENT16 RGB565 RGBA4 RGB5_A1'],
  [3,'RGB8 SRGB8'],[4,'RGBA8 SRGB8_ALPHA8 R32F RG16F DEPTH_COMPONENT24 DEPTH_COMPONENT32F DEPTH24_STENCIL8 R11F_G11F_B10F'],
  [6,'RGB16F'],[8,'RGBA16F RG32F DEPTH32F_STENCIL8'],[12,'RGB32F'],[16,'RGBA32F']
 ])for(const name of names.split(' '))pixel.set(gl[name],bytes)
 let bytes=0,sizes=new WeakMap(),slot=0,renderbuffer=null
 const textures=new Map(),buffers=new Map()
 function record(obj,size){
  if(!obj||!Number.isFinite(size))return
  bytes+=size-(sizes.get(obj)??0)
  if(size)sizes.set(obj,size)
  else sizes.delete(obj)
 }
 function track(name,fn){
  const original=gl[name].bind(gl)
  gl[name]=function(){const result=original(...arguments);fn(...arguments);return result}
 }
 track('bindBuffer',(target,obj)=>buffers.set(target,obj))
 track('bufferData',(target,data,usage,offset=0,count=0)=>{
  const length=typeof data==='number'?data:count?count*data.BYTES_PER_ELEMENT:
   (data?.byteLength??0)-offset*(data?.BYTES_PER_ELEMENT??1)
  record(buffers.get(target),length)
 })
 track('activeTexture',unit=>{slot=(unit-gl.TEXTURE0)*65536})
 track('bindTexture',(target,obj)=>textures.set(slot+target,obj))
 track('texStorage2D',(target,levels,format,w,h)=>{
  const faces=target===gl.TEXTURE_CUBE_MAP?6:1
  record(textures.get(slot+target),faces*storageBytes(pixel.get(format)??4,w,h,levels))
 })
 track('bindRenderbuffer',(target,obj)=>{renderbuffer=obj})
 track('renderbufferStorage',(target,format,w,h)=>record(renderbuffer,w*h*(pixel.get(format)??4)))
 track('renderbufferStorageMultisample',(target,samples,format,w,h)=>record(renderbuffer,w*h*(pixel.get(format)??4)*Math.max(1,samples)))
 for(const kind of ['Buffer','Texture','Renderbuffer'])track('delete'+kind,obj=>record(obj,0))
 gl.canvas.addEventListener('webglcontextlost',()=>{
  textures.clear();buffers.clear();slot=0;renderbuffer=null;sizes=new WeakMap();bytes=0
 })
 return ()=>bytes
}
