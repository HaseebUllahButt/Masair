// The Metro scan walks every mesh, including hidden detail levels. No camera or GPU is needed.
import * as THREE from 'three'
import { readFileSync } from 'node:fs'
import { buildRoute } from '../../src/core/route.js'
import { Net } from '../../src/core/ground/net.js'
import { unpack, unpackFine, withHeight } from '../../src/core/maps.js'
import { buildMetro } from '../../src/models/metro.js'

export function metroScene(){
  const read=name=>readFileSync(new URL('../../public/map/'+name,import.meta.url))
  const loadMap=name=>JSON.parse(read(name+'.json'))
  const bytes=name=>Uint8Array.from(read(name+'.bin')).buffer
  const meta=loadMap('terrain'), data=unpack(meta,bytes('height'))
  const terrain=withHeight({...meta,data,fine:unpackFine(meta,bytes('fine'),data)})
  const ctx={loadMap,terrain,scene:new THREE.Scene(),compactMetro:false}
  return {ctx,route:buildRoute(loadMap('route')),THREE,Net,buildMetro}
}
