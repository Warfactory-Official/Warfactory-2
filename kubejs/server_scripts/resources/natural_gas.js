// Energy kept: 32 natural gas (50 EU/mB) = 1 LNG = 4 refinery gas (400 EU/mB).
ServerEvents.recipes(event => {
    event.recipes.gtceu.vacuum_freezer('wf2:liquefy_natural_gas')
        .inputFluids(Fluid.of('gtceu:natural_gas', 8000))
        .outputFluids(Fluid.of('gtceu:liquid_natural_gas', 250)).duration(80).EUt(480)
    event.recipes.gtceu.fluid_heater('wf2:regasify_natural_gas').circuit(1)
        .inputFluids(Fluid.of('gtceu:liquid_natural_gas', 250))
        .outputFluids(Fluid.of('gtceu:natural_gas', 8000)).duration(40).EUt(30)

    // Stock 1:1 = x8 energy from nothing.
    let hits = 0
    const desulfurize = /^gtceu:(chemical_reactor|large_chemical_reactor)\/desulfurize_natural_gas$/
    event.forEachRecipe({ id: desulfurize }, () => hits++)
    if (hits === 0) throw new Error('desulfurize_natural_gas: missing')
    event.remove({ id: desulfurize })
    event.recipes.gtceu.chemical_reactor('wf2:desulfurize_natural_gas')
        .inputFluids(Fluid.of('gtceu:natural_gas', 16000), Fluid.of('gtceu:hydrogen', 250))
        .outputFluids(Fluid.of('gtceu:refinery_gas', 2000), Fluid.of('gtceu:hydrogen_sulfide', 125))
        .duration(160).EUt(30)
})
