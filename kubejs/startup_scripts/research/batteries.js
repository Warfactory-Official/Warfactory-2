// Batteries tab. Id `battery_<id>` => recipe gate in server_scripts/research/batteries.js.
// Sodium, lead-acid, single-use ungated: usable before a research unit exists.
// [id, tier, unlock item, sample item, sample count, requires]
const BATTERY_RESEARCH = [
    ['lv_cadmium', 'lv', 'gtceu:lv_cadmium_battery', 'gtceu:cadmium_dust', 2, []],
    ['mv_cadmium', 'mv', 'gtceu:mv_cadmium_battery', 'gtceu:cadmium_dust', 4, ['lv_cadmium']],
    ['hv_cadmium', 'hv', 'gtceu:hv_cadmium_battery', 'gtceu:cadmium_dust', 8, ['mv_cadmium']],

    ['lv_lithium', 'lv', 'gtceu:lv_lithium_battery', 'gtceu:lithium_dust', 2, ['lv_cadmium']],
    ['mv_lithium', 'mv', 'gtceu:mv_lithium_battery', 'gtceu:lithium_dust', 4, ['lv_lithium']],
    ['hv_lithium', 'hv', 'gtceu:hv_lithium_battery', 'gtceu:lithium_dust', 8, ['mv_lithium']],

    ['ev_vanadium', 'ev', 'gtceu:ev_vanadium_battery', 'gtceu:vanadium_dust', 2, ['hv_lithium']],
    ['iv_vanadium', 'iv', 'gtceu:iv_vanadium_battery', 'gtceu:vanadium_dust', 4, ['ev_vanadium']],
    ['luv_vanadium', 'luv', 'gtceu:luv_vanadium_battery', 'gtceu:vanadium_dust', 8, ['iv_vanadium']],

    ['energium', 'hv', 'gtceu:energy_crystal', 'gtceu:lithium_dust', 12, ['hv_lithium']],
    ['lapotron', 'ev', 'gtceu:lapotron_crystal', 'gtceu:lithium_dust', 16, ['energium']],
    ['lapotronic_orb', 'iv', 'gtceu:lapotronic_energy_orb', 'gtceu:lapotron_crystal', 1, ['lapotron']],
    ['lapotronic_cluster', 'luv', 'gtceu:lapotronic_energy_orb_cluster', 'gtceu:lapotronic_energy_orb', 1, ['lapotronic_orb']],
]

// tier: [EU/t, runs, CWU/run, ticks/run]
const BATTERY_RESEARCH_COST = {
    lv: [30, 4, 32, 100],
    mv: [120, 6, 64, 120],
    hv: [480, 8, 128, 160],
    ev: [1920, 10, 256, 200],
    iv: [7680, 12, 512, 240],
    luv: [30720, 14, 1024, 280],
}

StartupEvents.postInit(event => {
    WFResearch.category('batteries')
        .name('wf2.research.category.batteries')
        .icon(Item.of('gtceu:lv_lithium_battery'))
        .connectorColor(0xFF4FA8C8)
        .backgroundColor(0xFF0E1416)
        .register()

    BATTERY_RESEARCH.forEach(([id, tier, unlockId, sample, n, requires]) => {
        let [eut, runs, cwu, ticks] = BATTERY_RESEARCH_COST[tier]
        let unlock = Item.of(unlockId)
        WFResearch.builder(`battery_${id}`)
            .name(`wf2.research.battery_${id}.name`)
            .description(`wf2.research.battery_${id}.desc`)
            .category('batteries')
            .icon(unlock)
            .requires(requires.map(r => `battery_${r}`))
            .runs(runs).cwuPerRun(cwu).ticksPerRun(ticks).eut(eut)
            .itemTagPerRun(`gtceu:circuits/${tier}`, 2)
            .itemPerRun(Item.of(sample, n))
            .unlocks(unlock)
            .blueprint()
            .register()
    })
})
