import * as T from '../vendor/three/three.module.js'

// N-rooks patterns. Each column and row has one sample at its centre,
// so every setting covers the pixel without shifting the frame.
const rows=[
 [],[0],[0,1],[0,2,1],[1,3,0,2],[1,4,2,0,3],
 [1,4,2,5,0,3],[2,5,0,3,6,1,4],[3,6,1,5,2,7,4,0]
]

// The same triangle accumulates linear samples and resolves to the canvas.
// Three supplies the display transfer function only for the final draw.
const vertexShader=`
void main(){gl_Position=vec4(position.xy,0.,1.);}`
const fragmentShader=`
uniform highp sampler2D source;
uniform float scale,weight;
void main(){
 vec3 color=texelFetch(source,ivec2(gl_FragCoord.xy),0).rgb;
 gl_FragColor=vec4(color*scale,weight);
 #include <colorspace_fragment>
}`

export function photoAA(renderer){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const format={
  type:hdr?T.HalfFloatType:T.UnsignedByteType,
  colorSpace:hdr?T.LinearSRGBColorSpace:T.SRGBColorSpace,
  minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false
 }
 // The two targets stay at the drawing buffer resolution for every
 // sample count. Only a dive without postprocessing needs extra depth.
 const sample=new T.WebGLRenderTarget(1,1,format)
 const sum=new T.WebGLRenderTarget(1,1,format)
 const size=new T.Vector2(),projection=new T.Matrix4(),inverse=new T.Matrix4()
 const uniforms={source:{value:null},scale:{value:1},weight:{value:1}}
 const material=new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
 })
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const screen=new T.Mesh(geometry,material)
 screen.frustumCulled=false

 function render(camera,lens,samples,draw){
  const n=Number.isInteger(samples)?T.MathUtils.clamp(samples,1,8):1
  if(n===1){
   sample.setSize(1,1)
   sum.setSize(1,1)
   return draw(lens)
  }
  renderer.getDrawingBufferSize(size)
  sample.setSize(size.x,size.y)
  sum.setSize(size.x,size.y)
  const clear=renderer.autoClear,destination=renderer.getRenderTarget?.()??null
  projection.copy(camera.projectionMatrix)
  inverse.copy(camera.projectionMatrixInverse)
  const p=camera.projectionMatrix.elements
  const options={...lens,photoTarget:sample,photoIndex:0}
  try{
   // Only draw the current pose. Never carry samples across animation
   // ticks, even when both the camera and the subject are in motion.
   for(let i=0;i<n;i++){
    p[8]=projection.elements[8]+((2*i+1)/n-1)/size.x
    p[9]=projection.elements[9]+((2*rows[n][i]+1)/n-1)/size.y
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    options.photoIndex=i
    renderer.autoClear=true
    draw(options)
    renderer.setRenderTarget(sum)
    renderer.autoClear=false
    // Overwrite all pixels on the first tap. On byte-only hardware a
    // running mean avoids saturating the sum or quantising dark taps to 0.
    material.blending=i===0?T.NoBlending:hdr?T.AdditiveBlending:T.NormalBlending
    uniforms.source.value=sample.texture
    uniforms.scale.value=1
    uniforms.weight.value=hdr?1:1/(i+1)
    renderer.render(screen,camera)
   }
   renderer.setRenderTarget(destination)
   material.blending=T.NoBlending
   uniforms.source.value=sum.texture
   uniforms.scale.value=hdr?1/n:1
   uniforms.weight.value=1
   renderer.render(screen,camera)
  }finally{
   camera.projectionMatrix.copy(projection)
   camera.projectionMatrixInverse.copy(inverse)
   renderer.autoClear=clear
   renderer.setRenderTarget(destination)
  }
 }
 function dispose(){
  sample.dispose()
  sum.dispose()
  material.dispose()
  geometry.dispose()
 }
 return {render,dispose}
}
