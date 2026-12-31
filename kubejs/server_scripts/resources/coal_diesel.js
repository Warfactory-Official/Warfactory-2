// 120 B/h per EV reactor; costs ~2.5x the energy in the diesel: for a faction without oil.
ServerEvents.recipes(event => {
    event.recipes.gtceu.large_chemical_reactor('wf2:diesel_from_coal').circuit(8)
        .itemInputs('8x gtceu:coal_dust').inputFluids(Fluid.of('gtceu:hydrogen', 8000))
        .outputFluids(Fluid.of('gtceu:diesel', 2000)).duration(1200).EUt(1920)
})
