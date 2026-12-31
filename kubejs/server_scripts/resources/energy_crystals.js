// Numbers = proposals. Seed loss out of 10000 per run.
const CRYSTAL_SEED = 'wflib:battery'
const CRYSTAL_SEED_LOSS = 1000

ServerEvents.recipes(event => {
    const gt = event.recipes.gtceu
    ;['autoclave/energy_crystal_water', 'autoclave/energy_crystal_distilled', 'autoclave/energy_crystal_black_steel',
        'autoclave/energy_crystal_blue_steel', 'assembler/lapotron_crystal',
        // Unpacked cells come out unworn.
        'packer/unpackage_ev_lapotronic_battery', 'packer/unpackage_iv_lapotronic_battery',
        'packer/unpackage_luv_lapotronic_battery', 'packer/unpackage_zpm_lapotronic_battery',
        'packer/unpackage_uv_lapotronic_battery', 'packer/unpackage_uhv_ultimate_battery'].forEach(path => {
        let hits = 0
        event.forEachRecipe({ id: `gtceu:${path}` }, () => hits++)
        if (hits !== 1) throw new Error(`gtceu:${path}: ${hits} recipes`)
        event.remove({ id: `gtceu:${path}` })
    })

    gt.autoclave('wf2:energy_crystal')
        .chancedInput(CRYSTAL_SEED, CRYSTAL_SEED_LOSS).itemInputs('32x gtceu:lithium_dust')
        .inputFluids(Fluid.of('gtceu:distilled_water', 4000)).itemOutputs('gtceu:energy_crystal')
        .addCondition(WFResearch.condition('battery_energium')).duration(12000).EUt(480)

    // 4608 mB = 32 dust.
    gt.autoclave('wf2:lapotron_crystal')
        .chancedInput(CRYSTAL_SEED, CRYSTAL_SEED_LOSS).itemInputs('gtceu:energy_crystal')
        .inputFluids(Fluid.of('gtceu:lithium', 4608)).itemOutputs('gtceu:lapotron_crystal')
        .addCondition(WFResearch.condition('battery_lapotron')).duration(24000).EUt(1920)

    event.recipes.wfcore.rbmk_irradiation('wf2:battery_artefact')
        .itemInputs('gtceu:lapotron_crystal').itemOutputs(CRYSTAL_SEED)
        .addData('flux', 2000000).duration(1).hideDuration(true)
})
