// All numbers proposals. Limits per faction and per server: config/wfcore/bombs.toml.
ServerEvents.recipes(event => {
    event.recipes.wfcore.missile_factory('wf2:mininuke')
        .itemInputs('16x gtceu:plutonium_239_dust', '4x gtceu:beryllium_plate', '16x gtceu:titanium_plate', '4x #gtceu:circuits/ev', '32x gtceu:industrial_tnt')
        .inputFluids(Fluid.of('gtceu:rocket_fuel', 8000))
        .itemOutputs('wfcore:missile_mininuke').duration(12000).EUt(1920)
    event.recipes.gtceu.assembler('wf2:bomb_casing')
        .itemInputs('4x gtceu:robust_machine_casing', '64x gtceu:lead_plate', '16x gtceu:beryllium_plate', '32x gtceu:industrial_tnt', '8x #gtceu:circuits/iv')
        .itemOutputs('wfcore:bomb_casing').duration(12000).EUt(7680)
})
