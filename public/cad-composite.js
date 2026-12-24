import * as T from './vendor/three.module.js';

// Resolve colour and depth together. The final pass works in linear light,
// before the studio exposure and the display transfer function.
export function createComposite(renderer,camera){
  const gl=renderer.getContext();
  if(!renderer.extensions.has('EXT_color_buffer_float') ||
     !gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)?.length)
    return (scene)=>renderer.render(scene,camera);
  const target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:Math.min(4,renderer.capabilities.maxSamples)
  });
  const dimensions=new T.Vector2();
  const pass=new T.ShaderMaterial({
    uniforms:{
      beauty:{value:target.texture},zmap:{value:target.depthTexture},
      resolution:{value:dimensions},inverseProjection:{value:camera.projectionMatrixInverse}
    },
    depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 coord;
      void main(){ coord=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D beauty,zmap;
      uniform mat4 inverseProjection;
      uniform vec2 resolution;
      vec3 surface(vec2 uv) {
        float depth=texture2D(zmap,uv).r;
        vec4 v=inverseProjection*vec4(uv*2.-1.,depth*2.-1.,1.);
        return v.xyz/v.w;
      }
      // Use the nearest continuous neighbour at silhouettes to keep
      // foreground edges from shading unrelated background surfaces.
      vec3 tangentAt(vec3 p,vec2 delta){
        vec3 a=surface(coord+delta)-p,b=p-surface(coord-delta);
        return abs(a.z)<abs(b.z)?a:b;
      }
      void main(){
        vec3 p=surface(coord);
        vec2 pixel=1./resolution;
        vec3 n=normalize(cross(tangentAt(p,vec2(pixel.x,0.)),tangentAt(p,vec2(0.,pixel.y))));
        float radius=clamp(-p.z*.034,.045,.36);
        float extent=clamp(radius/(inverseProjection[1][1]*-2.*p.z)*resolution.y,3.,48.);
        float ao=0.;
        // Golden-angle disk, denser near contacts. A bounded kernel avoids
        // grey fringes on the fine wireframe and distant workshop walls.
        vec2 dir=vec2(.70710678,.70710678);
        for(int i=0;i<16;i++){
          float r=(float(i)+.5)/16.;
          vec2 offset=dir*(1.+extent*r*r)*pixel;
          vec3 d=surface(clamp(coord+offset,pixel,1.-pixel))-p;
          float d2=max(dot(d,d),.00000001);
          float angular=max(dot(n,d)*inversesqrt(d2)-.078,0.);
          ao+=angular*max(0.,1.-d2/(radius*radius));
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
        vec3 rgb=texture2D(beauty,coord).rgb;
        float contact=clamp(ao*.141,0.,.54);
        gl_FragColor=vec4(rgb*(1.-contact),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),pass));
  return scene=>{
    renderer.getDrawingBufferSize(dimensions);
    target.setSize(dimensions.x,dimensions.y);
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(screen,ortho);
  };
}
