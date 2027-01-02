// TODO drop the check once the pack's wfcore jar has the tank
if (Item.exists('wfcore:pressure_tank')) {
    ServerEvents.recipes(event => {
        event.recipes.gtceu.assembler('wf2:pressure_tank').circuit(1)
            .itemInputs('6x gtceu:stainless_steel_plate', '2x gtceu:stainless_steel_ring', '2x gtceu:rubber_ring', 'minecraft:glass_pane')
            .itemOutputs('wfcore:pressure_tank').duration(200).EUt(120)
    })
}
