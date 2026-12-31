// One circuit per suit: no input set may cover another suit's. No recolouring: worn suit -> new suit.
const SUIT = id => `ma_stalker_remix:ssp_${id}`
const SUIT_BASE = ['wf2:gas_mask_fittings', '8x gtceu:rubber_plate', '2x minecraft:glass_pane']

const HAZARD_SUITS = {
    blue: ['16x gtceu:fine_copper_wire', '8x gtceu:polyvinyl_chloride_foil'],
    red: ['16x gtceu:aluminium_foil', '4x #minecraft:wool'],
    yellow: ['8x gtceu:polyvinyl_chloride_plate'],
    orange: ['12x gtceu:lead_plate'],
}
const ALL_ROUND_SUITS = ['green', 'white', 'brown', 'olive', 'slate', 'cobalt', 'hivis_orange', 'hivis_yellow', 'sand', 'khaki', 'salmon', 'isg']

ServerEvents.recipes(event => {
    event.recipes.gtceu.assembler('wf2:respirator_filter').circuit(1)
        .itemInputs('2x gtceu:steel_plate', '4x gtceu:charcoal_dust', '4x minecraft:paper')
        .itemOutputs('ma_stalker_remix:respirator_filter').duration(200).EUt(30)
    event.recipes.gtceu.assembler('wf2:gas_mask_fittings').circuit(2)
        .itemInputs('2x gtceu:rubber_plate', '4x gtceu:rubber_ring', '2x gtceu:steel_plate')
        .itemOutputs('wf2:gas_mask_fittings').duration(200).EUt(30)

    Object.entries(HAZARD_SUITS).forEach(([id, lining], i) => {
        event.recipes.gtceu.assembler(`wf2:ssp_${id}`).circuit(1 + i)
            .itemInputs(SUIT_BASE.concat(lining))
            .itemOutputs(SUIT(id)).duration(600).EUt(120)
    })
    ALL_ROUND_SUITS.forEach((id, i) => {
        event.recipes.gtceu.assembler(`wf2:ssp_${id}`).circuit(5 + i)
            .itemInputs(SUIT_BASE.concat(['8x gtceu:polytetrafluoroethylene_plate', '16x gtceu:aluminium_foil', '4x gtceu:lead_plate']))
            .itemOutputs(SUIT(id)).duration(900).EUt(480)
    })
})
