// Hollow point + armour-piercing rounds: Ammo Press behind research, hand press recipes removed. All numbers proposals.
// [calibre, kg a round, case plate, hp, ap, tungsten]
const SPECIAL_ROUNDS = [
    ['9x19', 0.012, 'brass', ['hp'], ['ap'], []],
    ['9x18', 0.01, 'steel', ['hp'], ['ap'], []],
    ['9x21_gyurza', 0.0125, 'brass', [], ['ap'], []],
    ['11.43x23', 0.021, 'brass', ['hp'], [], []],
    ['5.45x39', 0.0102, 'steel', ['hp'], ['ap', 'ap_7n24', 'ap_7n40'], ['ap_7n39']],
    ['5.56x45', 0.0123, 'brass', ['mk262', 'mk255'], [], ['ap']],
    ['7.62x39', 0.0163, 'steel', ['hp'], ['ap'], []],
    ['9x39', 0.023, 'steel', [], ['ap'], []],
    ['7.62x51', 0.024, 'brass', ['m118lr', 'mk316'], ['ap', 'm61'], []],
    ['7.62x54r', 0.022, 'steel', ['hp'], ['ap'], []],
    ['7.62x63', 0.025, 'brass', [], ['ap'], []],
    ['7.92x57', 0.026, 'brass', [], ['ap'], []],
    ['12ga', 0.04, 'brass', [], ['sabot'], []],
    ['8.6x70', 0.046, 'brass', [], ['ap'], []],
    ['12.7x99', 0.115, 'brass', [], ['ap', 'm8', 'm20'], ['slap', 'slap_t']],
    ['12.7x108', 0.13, 'steel', [], ['ap'], []],
    ['13.9x99b', 0.11, 'brass', [], ['ap'], []],
    ['14.5x114', 0.2, 'steel', [], ['ap'], []],
]
// [research, core item, cores per kg, EU/t, ticks per kg]
const SPECIAL_KINDS = [
    ['ammo_hollow_point', 'gtceu:lead_ingot', 4, 30, 600],
    ['ammo_armor_piercing', 'wfcore:chromoly_rod', 12, 480, 1600],
    ['ammo_tungsten_core', 'wfcore:tungsten_heavy_alloy_rod', 16, 7680, 2400],
]

ServerEvents.recipes(event => {
    // Calibres share plate, powder and core counts => circuit unique per core item.
    const circuits = [0, 0, 0]
    SPECIAL_ROUNDS.forEach(([calibre, kg, metal, hp, ap, tungsten]) => {
        let batch = kg > 0.03 ? 8 : 32, mass = batch * kg
        let item = `wflib:cartridge_${calibre.replace('.', '_')}`
        ;[hp, ap, tungsten].forEach((rounds, kind) => {
            let [research, core, cores, eut, ticks] = SPECIAL_KINDS[kind]
            rounds.forEach(round => {
                let hand = { id: `mineassault:ammo_press/${calibre}/${round}` }, hits = 0
                event.forEachRecipe(hand, () => hits++)
                if (hits === 0) throw new Error(`${calibre}/${round}: no hand press recipe`)
                event.remove(hand)
                event.recipes.wfcore.ammo_press(`wf2:ammo/${calibre}/${round}`)
                    .itemInputs(`${Math.ceil(mass * 4)}x gtceu:${metal}_plate`, `${Math.ceil(mass * 6)}x minecraft:gunpowder`, `${Math.ceil(mass * cores)}x ${core}`)
                    .circuit(++circuits[kind])
                    .itemOutputs(`${batch}x ${item}[wflib:ammo_variant="wflib:${calibre}/${round}"]`)
                    .duration(Math.ceil(mass * ticks)).EUt(eut)
                    .addCondition(WFResearch.condition(research))
            })
        })
    })
})
