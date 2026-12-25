// Both the rider and the ground worker use the same small table. No network request during a ride.
import turns from '../../../public/map/turns.json' with {type:'json'}
export {turns}

// Metres along the selected carriageway. Positive margin leaves room for the vehicle.
export function openingAt(dir,s,margin=0){
  for(const t of turns){
    const a=t[dir]
    if(a && s>=a.lo+margin && s<=a.hi-margin)return t
  }
  return null
}

// Covers the median and a metre inside each carriageway. Test the roads themselves separately.
export function drivable(x,z,margin=0){
  for(const t of turns){
    const a=t.north,b=t.south,dx=b.x-a.x,dz=b.z-a.z
    const u=x-a.x,v=z-a.z,L=Math.hypot(dx,dz)
    const across=(u*dx+v*dz)/L
    if(across>=-1 && across<=L+1 && Math.abs(u*dz-v*dx)<=L*(t.width/2-margin))return true
  }
  return false
}
