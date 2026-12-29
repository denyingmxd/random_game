import { bayGlory } from './harbor-wheel.js'
import { harborMarket } from './harbor-market.js'
import { harborArchitecture } from './harbor-architecture.js'
import { harborWater } from './harbor-water.js'
import { harborPark } from './harbor-park.js'

export class Harbor {
  constructor(city) {
    const { scene, space, street } = city
    const wheel = bayGlory(scene, space, street)
    this.wheel = wheel.update
    this.ride = wheel.ride
    this.market = harborMarket(scene, space, street)
    this.architecture = harborArchitecture(scene, space, street)
    this.water = harborWater(scene, space, street)
    this.park = harborPark(city)
  }
  update(t, camera) {
    const viewpoint = camera?.position || camera || { x: 0, z: 0 }
    this.wheel(t, viewpoint)
    this.market(viewpoint)
    this.architecture(t, viewpoint)
    this.water(t, viewpoint)
    this.park(viewpoint)
  }
}
