ServerEvents.recipes(event => {
    event.recipes.wfcore.drilling('wf2:drill_lithium').itemOutputs('gtceu:raw_lithium')
        .addCondition(WFDeposits.condition('wf2:lithium_deposit')).duration(200).EUt(480)
    // 12 Li/h at EV, x4 per tier (large reactor overclocks perfectly).
    event.recipes.gtceu.large_chemical_reactor('wf2:lithium_from_salt_water')
        .inputFluids(Fluid.of('gtceu:salt_water', 25000)).circuit(7)
        .itemOutputs('2x gtceu:lithium_chloride_dust').duration(6000).EUt(1920)

    // Lithium from clay undercuts both.
    const clay = 'gtceu:electrolyzer/decomposition_electrolyzing_clay'
    let hits = 0
    event.forEachRecipe({ id: clay }, () => hits++)
    if (hits !== 1) throw new Error(`${clay}: missing`)
    event.remove({ id: clay })
    event.recipes.gtceu.electrolyzer('wf2:clay_electrolysis').itemInputs('13x gtceu:clay_dust')
        .itemOutputs('2x gtceu:sodium_dust', '2x gtceu:aluminium_dust', '2x gtceu:silicon_dust')
        .outputFluids(Fluid.of('minecraft:water', 6000)).duration(182).EUt(60)
})
