// Recipe finish => CombinedAssault vehicle spawns on the factory bed. Balance TBD.
// Circuit n = nth recipe on its factory: one map's inputs can contain another's => wrong vehicle.
// light_plane_assembler: no CA plane fits its bed (AV-8B footprint 18 m hits the walls).
// [recipe, vehicle, factory, EUt, ticks, items, tags, fluids]
const VEHICLE_RECIPES = [
    ['humvee', 'combinedassault:humvee', 'light_ground_vehicle_factory', 120, 400,
        [['gtceu:steel_plate', 16], ['gtceu:rubber_plate', 8], ['gtceu:copper_single_cable', 16]],
        [['#gtceu:circuits/mv', 2]], []],
    ['m983', 'combinedassault:m983', 'light_ground_vehicle_factory', 120, 600,
        [['gtceu:steel_plate', 32], ['gtceu:rubber_plate', 16], ['gtceu:copper_single_cable', 24]],
        [['#gtceu:circuits/mv', 4]], []],
    ['m142', 'combinedassault:m142', 'heavy_vehicle_depot', 480, 800,
        [['gtceu:steel_plate', 48], ['gtceu:aluminium_plate', 16], ['gtceu:gold_single_cable', 16]],
        [['#gtceu:circuits/hv', 4]], []],
    ['m1a2', 'combinedassault:m1a2', 'tank_assembly', 1920, 1200,
        [['gtceu:steel_plate', 64], ['gtceu:titanium_plate', 32], ['gtceu:aluminium_single_cable', 32]],
        [['#gtceu:circuits/ev', 4]], [['gtceu:lubricant', 2000]]],
    ['ah_6', 'combinedassault:ah_6', 'helicopter_assembler', 480, 800,
        [['gtceu:aluminium_plate', 32], ['gtceu:gold_single_cable', 16]],
        [['#gtceu:circuits/hv', 4]], []],
    ['av8b', 'combinedassault:av8b', 'heavy_plane_assembler', 1920, 1200,
        [['gtceu:aluminium_plate', 48], ['gtceu:titanium_plate', 16], ['gtceu:aluminium_single_cable', 24]],
        [['#gtceu:circuits/ev', 4]], []],
    ['a10', 'combinedassault:a10', 'heavy_plane_assembler', 1920, 1600,
        [['gtceu:titanium_plate', 64], ['gtceu:aluminium_plate', 32], ['gtceu:aluminium_single_cable', 32]],
        [['#gtceu:circuits/ev', 8]], []],
    ['riverine', 'combinedassault:riverine', 'naval_vehicle_deployer', 120, 400,
        [['gtceu:aluminium_plate', 16], ['gtceu:copper_single_cable', 8]],
        [['#gtceu:circuits/mv', 2]], []],
]

ServerEvents.recipes(event => {
    let circuits = {}
    VEHICLE_RECIPES.forEach(v => {
        try {
            let r = WFVehicles.recipe(`kubejs:vehicle/${v[0]}`, v[1], v[2])
            v[5].forEach(i => r.item(i[0], i[1]))
            v[6].forEach(t => r.tag(t[0], t[1]))
            v[7].forEach(f => r.fluid(f[0], f[1]))
            circuits[v[2]] = (circuits[v[2]] || 0) + 1
            r.circuit(circuits[v[2]])
            r.EUt(v[3]).duration(v[4]).add(event)
        } catch (e) {
            console.error(`[WF] vehicle recipe ${v[0]} (${v[1]} @ ${v[2]}) skipped: ${e}`)
        }
    })
})
