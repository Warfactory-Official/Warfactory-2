// Battery recipe gates. Research defined in startup_scripts/research/batteries.js.
// Lithium gated in server_scripts/power/batteries.js, crystals in server_scripts/resources/energy_crystals.js. Substation capacitor blocks, unpackaging left open.
const BATTERY_GATES = {
    lv_cadmium: 'gtceu:canner/cadmium_battery_lv',
    mv_cadmium: 'gtceu:canner/cadmium_battery_mv',
    hv_cadmium: 'gtceu:canner/cadmium_battery_hv',
    ev_vanadium: 'gtceu:canner/vanadium_battery_ev',
    iv_vanadium: 'gtceu:canner/vanadium_battery_iv',
    luv_vanadium: 'gtceu:canner/vanadium_battery_luv',
    lapotronic_orb: /^gtceu:circuit_assembler\/lapotronic_energy_orb(_soldering_alloy)?$/,
    lapotronic_cluster: 'gtceu:assembly_line/lapotronic_energy_orb_cluster',
}

// FIXME: GT addCondition throws on a recipe that already has one (loaded list is immutable).
const CONDITIONS = Java.loadClass('com.gregtechceu.gtceu.integration.kjs.recipe.GTRecipeSchema').CONDITIONS
const ArrayList = Java.loadClass('java.util.ArrayList')

ServerEvents.recipes(event => {
    Object.entries(BATTERY_GATES).forEach(([id, recipe]) => {
        let hits = 0
        event.forEachRecipe({ id: recipe }, r => {
            let existing = r.getValue(CONDITIONS)
            if (existing != null) r.setValue(CONDITIONS, new ArrayList(existing))
            r.addCondition(WFResearch.condition(`battery_${id}`))
            hits++
        })
        if (hits === 0) throw new Error(`battery gate ${id}: no recipes`)
        console.info(`battery gate ${id}: ${hits}`)
    })
})
