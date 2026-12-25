// The town streets for the ground checks: their numbers go to the net, their shapes to the pieces of the map.
import {Town} from '../../src/town/net.js'
import {buildCell} from '../../src/town/ground.js'
export async function withTown(net,route,load){
  const town=net.town=new Town(load('town/index'),route,async n=>load('town/'+n)),made=new Map()
  await town.need(town.index.cells)
  /** [[shape, is it road?]] of the town cells on the map piece i, j */
  net.townShapes=(i,j)=>town.within(i*256,j*256,i*256+256,j*256+256).flatMap(n=>{
    if(!made.has(n)){
      const [a,b]=n.split('_').map(Number),near=[town.cells.get(n)]
      for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const c=(u||v)&&town.cells.get(`${a+u}_${b+v}`);if(c)near.push(c)}
      const o=buildCell(town,near,()=>1);made.set(n,[[o.road,true],[o.hard,false]].filter(m=>m[0]))
    }
    return made.get(n)
  }).map(([m,road])=>{ // each triangle belongs to one piece
    const idx=[],{pos:p,at}=m
    for(let k=0;k<m.idx.length;k+=3){
      const [a,b,c]=[0,1,2].map(q=>m.idx[k+q]*3),x=(p[a]+p[b]+p[c])/3+at[0],z=(p[a+2]+p[b+2]+p[c+2])/3+at[2]
      if(Math.floor(x/256)===i&&Math.floor(z/256)===j)idx.push(m.idx[k],m.idx[k+1],m.idx[k+2])
    }
    return [{...m,idx},road]
  })
}

