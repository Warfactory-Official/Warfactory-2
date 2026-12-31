// Recipe finish => CombinedAssault vehicle spawns on the factory bed. Balance TBD.
// Circuit n = nth recipe on its factory: one map's inputs can contain another's => wrong vehicle.
// light_plane_assembler: no CA plane fits its bed (AV-8B footprint 18 m hits the walls).
// ticks: 10-30 min, by size and tier.
// [recipe, vehicle, factory, EUt, ticks, items, tags, fluids]
const VEHICLE_RECIPES = [
    ['humvee', 'combinedassault:humvee', 'light_ground_vehicle_factory', 120, 12000,
        [['gtceu:steel_plate', 16], ['gtceu:rubber_plate', 8], ['gtceu:copper_single_cable', 16]],
        [['#gtceu:circuits/mv', 2]], []],
    ['m983', 'combinedassault:m983', 'light_ground_vehicle_factory', 120, 14400,
        [['gtceu:steel_plate', 32], ['gtceu:rubber_plate', 16], ['gtceu:copper_single_cable', 24]],
        [['#gtceu:circuits/mv', 4]], []],
    ['m142', 'combinedassault:m142', 'heavy_vehicle_depot', 480, 24000,
        [['gtceu:steel_plate', 48], ['gtceu:aluminium_plate', 16], ['gtceu:gold_single_cable', 16]],
        [['#gtceu:circuits/hv', 4]], []],
    ['m1a2', 'combinedassault:m1a2', 'tank_assembly', 1920, 30000,
        [['gtceu:steel_plate', 64], ['gtceu:titanium_plate', 32], ['gtceu:aluminium_single_cable', 32]],
        [['#gtceu:circuits/ev', 4]], [['gtceu:lubricant', 2000]]],
    ['ah_6', 'combinedassault:ah_6', 'helicopter_assembler', 480, 18000,
        [['gtceu:aluminium_plate', 32], ['gtceu:gold_single_cable', 16]],
        [['#gtceu:circuits/hv', 4]], []],
    ['av8b', 'combinedassault:av8b', 'heavy_plane_assembler', 1920, 30000,
        [['gtceu:aluminium_plate', 48], ['gtceu:titanium_plate', 16], ['gtceu:aluminium_single_cable', 24]],
        [['#gtceu:circuits/ev', 4]], []],
    ['a10', 'combinedassault:a10', 'heavy_plane_assembler', 1920, 36000,
        [['gtceu:titanium_plate', 64], ['gtceu:aluminium_plate', 32], ['gtceu:aluminium_single_cable', 32]],
        [['#gtceu:circuits/ev', 8]], []],
    ['riverine', 'combinedassault:riverine', 'naval_vehicle_deployer', 120, 12000,
        [['gtceu:aluminium_plate', 16], ['gtceu:copper_single_cable', 8]],
        [['#gtceu:circuits/mv', 2]], []],
    ['rail_flatbed', 'combinedassault:rail_flatbed', 'rail_shop', 30, 12000,
        [['gtceu:steel_plate', 32]],
        [['#gtceu:circuits/lv', 1]], []],
    ['rail_wagon', 'combinedassault:rail_wagon', 'rail_shop', 30, 12000,
        [['gtceu:steel_plate', 40]],
        [['#gtceu:circuits/lv', 1]], []],
    ['rail_tanker', 'combinedassault:rail_tanker', 'rail_shop', 30, 14400,
        [['gtceu:steel_plate', 48], ['gtceu:rubber_plate', 8]],
        [['#gtceu:circuits/lv', 1]], []],
    ['rail_coach', 'combinedassault:rail_coach', 'rail_shop', 120, 14400,
        [['gtceu:steel_plate', 40], ['gtceu:aluminium_plate', 16], ['gtceu:copper_single_cable', 16]],
        [['#gtceu:circuits/mv', 2]], []],
    ['rail_transporter', 'combinedassault:rail_transporter', 'rail_shop', 480, 18000,
        [['gtceu:steel_plate', 64], ['gtceu:aluminium_plate', 16]],
        [['#gtceu:circuits/hv', 2]], []],
    ['rail_pylon', 'combinedassault:rail_pylon', 'rail_shop', 480, 21600,
        [['gtceu:steel_plate', 40], ['gtceu:aluminium_plate', 24], ['gtceu:gold_single_cable', 16]],
        [['#gtceu:circuits/hv', 4]], []],
    ['rail_mim104', 'combinedassault:rail_mim104', 'rail_shop', 480, 24000,
        [['gtceu:steel_plate', 64], ['gtceu:aluminium_plate', 32], ['gtceu:gold_single_cable', 32]],
        [['#gtceu:circuits/hv', 8]], []],
    ['rail_steam', 'combinedassault:rail_steam', 'rail_shop', 30, 14400,
        [['gtceu:steel_plate', 64], ['gtceu:copper_single_cable', 8]],
        [['#gtceu:circuits/lv', 4]], []],
    ['rail_battery', 'combinedassault:rail_battery', 'rail_shop', 1920, 24000,
        [['gtceu:steel_plate', 48], ['gtceu:titanium_plate', 16], ['gtceu:aluminium_single_cable', 32]],
        [['#gtceu:circuits/ev', 4]], []],
    ['rail_electric', 'combinedassault:rail_electric', 'rail_shop', 1920, 30000,
        [['gtceu:steel_plate', 56], ['gtceu:titanium_plate', 32], ['gtceu:aluminium_single_cable', 32]],
        [['#gtceu:circuits/ev', 4]], []],
    ['rail_locomotive', 'combinedassault:rail_locomotive', 'rail_shop', 480, 21600,
        [['gtceu:steel_plate', 64], ['gtceu:aluminium_plate', 24], ['gtceu:gold_single_cable', 16]],
        [['#gtceu:circuits/hv', 4]], []],
    ['rail_drill', 'combinedassault:rail_drill', 'rail_shop', 480, 24000,
        [['gtceu:steel_plate', 64], ['gtceu:aluminium_plate', 32], ['gtceu:gold_single_cable', 24]],
        [['#gtceu:circuits/hv', 6]], []],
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
