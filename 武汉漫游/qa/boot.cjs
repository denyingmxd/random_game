const {check}=require('./browser.cjs')
check(async({p,delay,expect})=>{
  const q=await p.evaluate(()=>{
    const {r,states}=__whTest
    return {states, extensions:!!r.renderer.getContext().getExtension('KHR_parallel_shader_compile'),
      programs:r.renderer.info.programs.map(a=>[a.name, a.vertexShader?1:0]),
      geometries:r.renderer.info.memory.geometries,draws:r.draws,triangles:r.triangles}
  })
  console.log(q)
  expect.ok(q.states.at(-1)[1]<42000)
})
