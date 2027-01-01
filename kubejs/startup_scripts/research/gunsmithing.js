// Gunsmithing tab: gun alloys (wfcore). Id `alloy_<material>` => recipe gate in server_scripts/research/gunsmithing.js.
// gilding_metal, zamak ungated: needed before a research unit exists.
// Branches: ammunition / actions + barrels / frames; merge at EV-IV.
// [material, tier, unlock prefix, sample item, sample count, requires]
const GUN_RESEARCH = [
    ['bimetal', 'lv', 'plate', 'wfcore:gilding_metal_foil', 4, []],
    ['tungsten_heavy_alloy', 'iv', 'ingot', 'gtceu:tungsten_dust', 1, ['bimetal', 'cmv_steel']],
    ['staballoy', 'iv', 'ingot', 'gtceu:uranium_238_dust', 2, ['tungsten_heavy_alloy', 'ti_6al_4v']],

    ['chrome_silicon_steel', 'lv', 'spring', 'gtceu:steel_plate', 4, []],
    ['chromoly', 'mv', 'ingot', 'gtceu:molybdenum_dust', 1, ['chrome_silicon_steel']],
    ['cmv_steel', 'hv', 'ingot', 'gtceu:vanadium_dust', 1, ['chromoly']],
    ['stainless_416r', 'hv', 'ingot', 'gtceu:stainless_steel_plate', 4, ['chromoly']],
    ['carpenter_158', 'hv', 'ingot', 'gtceu:nickel_plate', 4, ['chromoly', 'chrome_silicon_steel']],
    ['inconel_718', 'ev', 'ingot', 'gtceu:niobium_dust', 1, ['cmv_steel', 'carpenter_158']],

    ['aluminium_7075', 'mv', 'ingot', 'gtceu:aluminium_plate', 4, []],
    ['glass_filled_nylon', 'mv', 'plate', 'gtceu:glass_dust', 4, ['aluminium_7075']],
    ['ti_6al_4v', 'ev', 'ingot', 'gtceu:titanium_plate', 2, ['aluminium_7075']],
]

// [id, tier, unlock round, sample item, sample count, requires]
const AMMO_RESEARCH = [
    ['hollow_point', 'lv', '9x19/hp', 'gtceu:lead_ingot', 4, ['alloy_bimetal']],
    ['armor_piercing', 'hv', '7.62x51/ap', 'wfcore:chromoly_rod', 4, ['ammo_hollow_point', 'alloy_chromoly']],
    ['tungsten_core', 'iv', '5.56x45/ap', 'wfcore:tungsten_heavy_alloy_rod', 2, ['ammo_armor_piercing', 'alloy_tungsten_heavy_alloy']],
]

// tier: [EU/t, runs, CWU/run, ticks/run]
const GUN_RESEARCH_COST = {
    lv: [30, 4, 32, 100],
    mv: [120, 6, 64, 120],
    hv: [480, 8, 128, 160],
    ev: [1920, 10, 256, 200],
    iv: [7680, 12, 512, 240],
}

StartupEvents.postInit(event => {
    WFResearch.category('gunsmithing')
        .name('wf2.research.category.gunsmithing')
        .icon(Item.of('wfcore:chromoly_ingot'))
        .connectorColor(0xFFC08040)
        .backgroundColor(0xFF14110E)
        .register()

    GUN_RESEARCH.forEach(([m, tier, prefix, sample, n, requires]) => {
        let [eut, runs, cwu, ticks] = GUN_RESEARCH_COST[tier]
        let unlock = Item.of(`wfcore:${m}_${prefix}`)
        WFResearch.builder(`alloy_${m}`)
            .name(`wf2.research.alloy_${m}.name`)
            .description(`wf2.research.alloy_${m}.desc`)
            .category('gunsmithing')
            .icon(unlock)
            .requires(requires.map(r => `alloy_${r}`))
            .runs(runs).cwuPerRun(cwu).ticksPerRun(ticks).eut(eut)
            .itemTagPerRun(`gtceu:circuits/${tier}`, 2)
            .itemPerRun(Item.of(sample, n))
            .unlocks(unlock)
            .blueprint()
            .register()
    })

    AMMO_RESEARCH.forEach(([id, tier, round, sample, n, requires]) => {
        let [eut, runs, cwu, ticks] = GUN_RESEARCH_COST[tier]
        let unlock = Item.of(`wflib:cartridge_${round.split('/')[0].replace('.', '_')}[wflib:ammo_variant="wflib:${round}"]`)
        WFResearch.builder(`ammo_${id}`)
            .name(`wf2.research.ammo_${id}.name`)
            .description(`wf2.research.ammo_${id}.desc`)
            .category('gunsmithing')
            .icon(unlock)
            .requires(requires)
            .runs(runs).cwuPerRun(cwu).ticksPerRun(ticks).eut(eut)
            .itemTagPerRun(`gtceu:circuits/${tier}`, 2)
            .itemPerRun(Item.of(sample, n))
            .unlocks(unlock)
            .blueprint()
            .register()
    })
})
