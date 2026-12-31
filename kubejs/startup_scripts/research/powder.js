// First, optional lesson: hydrogen sintering (server_scripts/powder/powder_metallurgy.js). Pays with slumped batches.
// Powder materials ungated: mainline GregTech needs no research.
StartupEvents.postInit(event => {
    WFResearch.category('powder')
        .name('wf2.research.category.powder')
        .icon(Item.of('gtceu:bronze_gear'))
        .connectorColor(0xFFB08A5A)
        .backgroundColor(0xFF12110F)
        .register()

    WFResearch.builder('powder_hydrogen')
        .name('wf2.research.powder_hydrogen.name')
        .description('wf2.research.powder_hydrogen.desc')
        .category('powder')
        .icon(Item.of('gtceu:bronze_gear_compact'))
        .runs(4).cwuPerRun(32).ticksPerRun(100).eut(120)
        .itemTagPerRun('gtceu:circuits/mv', 1)
        .itemPerRun(Item.of('gtceu:slumped_bronze', 1))
        .blueprint()
        .register()
})
